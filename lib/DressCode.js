var iclass = require('iclass');
var {Jossy} = require('jossy');
var {Parser} = require('./Parser');
var {Builder} = require('./Builder');
var {PrivateNames} = require('./PrivateNames');
var {ComponentNames} = require('./ComponentNames');
var path = require('path');
var fs = require('fs');
var {promisify} = require('util');
var ecmaParser = require('./ecma-parser');

var readFile = promisify(fs.readFile);
var readdir = promisify(fs.readdir);
var stat = promisify(fs.stat);

module.exports.DressCode = iclass.create(Jossy, {
    dresscodeFileName: '.dresscode',

    parserCtor: Parser,


    constructor: function(debugMode, failOnErrors, globalContainer) {
        Jossy.call(this, failOnErrors);

        this._debugMode = debugMode;
        this._globalContainer = globalContainer;
        this._guardPath = null;
        this._guardCode = null;
        if (globalContainer) {
            if (!/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(globalContainer)) {
                throw new Error(`DressCode: the global container name "${globalContainer}" is not a valid JavaScript identifier.`);
            }
            // Random name, so the virtual path never collides with a real file;
            // path.resolve makes it absolute, so every file resolves the import to
            // this same canonical path — exactly one guard builder (and, through
            // Jossy code deduplication, one guard copy) per output, no matter how
            // many files import it.
            this._guardPath = path.resolve(`${Math.random().toString(36).slice(2)}.js`);
            this._guardCode = `var ${globalContainer} = typeof ${globalContainer} === 'undefined' ? {} : ${globalContainer};
`;
        }
        this._dresscodeFilePromises = {};
        this._componentsInDirPromises = {};
        this._componentsForDirPromises = {};
        this._componentsForDir = {};
        this._privateNames = new PrivateNames();
        this._componentNames = new ComponentNames();
    },

    setPrivateNamesDict: function(names) {
        this._privateNames.setDict(names);
    },

    getPrivateNamesDict: function() {
        return this._privateNames.getDict();
    },

    setComponentNamesDict: function(names) {
        this._componentNames.setDict(names);
    },

    getComponentNamesDict: function() {
        return this._componentNames.getDict();
    },

    getDresscodeFileContent: function(dirname) {
        if (!this._dresscodeFilePromises[dirname]) {
            var dresscodeFilePath = path.join(dirname, this.dresscodeFileName);
            this._dresscodeFilePromises[dirname] = readFile(dresscodeFilePath, 'utf8').then((content) => {
                return content.split('\n').map((line) => {
                    line = line.trim();
                    if (line) {
                        return path.resolve(dirname, line);
                    }
                }).filter(Boolean);
            }).catch((err) => {
                if (err.code === 'ENOENT') {
                    var parentDirname = path.dirname(dirname);
                    return parentDirname === dirname ? [] : this.getDresscodeFileContent(parentDirname);
                } else {
                    throw err;
                }
            });
        }
        return this._dresscodeFilePromises[dirname];
    },

    getComponentsInDir: function(dirname) {
        if (!this._componentsInDirPromises[dirname]) {
            this._componentsInDirPromises[dirname] = this._makeComponentsInDir(dirname);
        }
        return this._componentsInDirPromises[dirname];
    },

    getComponentsForDir: function(dirname) {
        if (!this._componentsForDirPromises[dirname]) {
            this._componentsForDirPromises[dirname] = this._makeComponentsForDir(dirname);
        }
        return this._componentsForDirPromises[dirname];
    },

    // Jossy's clearCache only resets Jossy's own caches. Reset the DressCode caches too,
    // otherwise a component added to the disk after a build never reaches bycname.
    clearCache: function() {
        module.exports.DressCode.superclass.clearCache.call(this);
        this._dresscodeFilePromises = {};
        this._componentsInDirPromises = {};
        this._componentsForDirPromises = {};
        this._componentsForDir = {};
    },


    _parse: function(fname) {
        return this.getComponentsForDir(path.dirname(fname)).then(() => {
            return module.exports.DressCode.superclass._parse.call(this, fname);
        });
    },

    _getInjection: function(injections, position) {
        // An injection is a string to insert at a position, optionally followed
        // by a replacement of the [position, replaceEnd) source span. Usage
        // spans never overlap (same-start usages are deduplicated to the longest;
        // different starts are different identifier chains), so a single
        // descending splice is always safe.
        if (!injections[position]) {
            injections[position] = {content: '', replace: '', replaceEnd: null};
        }
        return injections[position];
    },

    _endOfLine: function(code, position) {
        // Advances a position (a statement end) to the start of the next line.
        // A statement ending at EOF has no newline after it: the caller appends
        // one to `code` when the position is the file's end.
        if (code[position] === '\n') {
            return position + 1;
        } else if (code[position] === '\r' && code[position + 1] === '\n') {
            return position + 2;
        } else if (code[position] === '\r') {
            return position + 1;
        } else if (position === code.length) {
            return position + 1;
        }
        return position;
    },

    _parseCode: function(code, fname) {
        var {usages, declarations, variables, error} = ecmaParser.parse(code);
        if (error && (this._debugMode || this._failOnErrors)) {
            console.warn(`DressCode: ${fname}: ${error.message} — syntax error, the file will be passed through unprocessed.`);
        }
        var components = this._componentsForDir[path.dirname(fname)];
        var componentInFile = components.byfname[fname];
        var injections = {};
        var labelPositions = {};
        if (this._globalContainer) {
            // Re-register the guard virtual file on every parse: Jossy's clearCache
            // wipes _internalFiles. The entry file is always parsed before its
            // dependencies (the guard) are resolved, so the registration precedes
            // the guard's own _readFile.
            this._internalFiles[this._guardPath] = this._guardCode;
            if (fname !== this._guardPath) {
                // Prepend through the position-0 injection, never by string
                // concatenation: every other injection position is computed from
                // the original code's AST and must not shift. The import line lands
                // in Jossy's imports block, so the guard follows the user's
                // //#imports directive wherever it is. (Edge: a shebang on the
                // first line ends up below the guard in the output — documented.)
                var first = this._getInjection(injections, 0);
                first.content = `//#import ${this._guardPath}\n` + first.content;
            }
        }
        if (componentInFile) {
            declarations.forEach((declaration) => {
                if (declaration.leftPart.left === componentInFile.cname && /^[a-z]/.test(declaration.leftPart.right) && !['prototype', 'toString', 'valueOf', 'constructor'].includes(declaration.leftPart.right)) {
                    var startPosition = declaration.start;
                    this._getInjection(injections, startPosition).content += `/*#dresscode_label ${declaration.leftPart.right}#*/`;
                    labelPositions[startPosition] = true;
                    var endPosition = this._endOfLine(code, declaration.end);
                    if (declaration.end === code.length) {
                        code += '\n';
                    }
                    injections[endPosition] = {content: endPosition === declaration.end ? `/*#dresscode_endlabel ${declaration.leftPart.right}#*/` : `//#dresscode_endlabel ${declaration.leftPart.right}\n`, replace: '', replaceEnd: null};
                }
            });
        }
        usages.forEach((usage) => {
            var cname;
            var requireName;
            var keptTail;
            if (/^[a-z]/.test(usage.right)) {
                // Lowercase tail: the leftmost part names the component. The full
                // chain is either that component plus a kept tail (a built-in
                // property like prototype) or a container function that is a unit
                // under its full name.
                cname = usage.left;
                requireName = usage.cname;
                keptTail = ['prototype', 'toString', 'valueOf', 'constructor'].includes(usage.right);
            } else if (/^[A-Z]/.test(usage.right) && !components.bycname[usage.cname] && /^[A-Z0-9_]+$/.test(usage.right)) {
                // An all-caps name (e.g. VERSION) is a constant-like member of a component,
                // not a component itself: include the leftmost known component of the chain.
                // If the full cname does exist in bycname (a file named in all-caps), the
                // original rule wins and this branch is skipped.
                cname = usage.left;
                requireName = usage.left;
                keptTail = true;
            } else {
                // Uppercase tail (e.g. App): the full chain is the component itself.
                cname = usage.cname;
                requireName = usage.cname;
                keptTail = false;
            }
            if (components.bycname[cname]) {
                var injection = this._getInjection(injections, usage.start);
                if (!injection.content) {
                    injection.content = `/*#require ${requireName}#*/`;
                } else if (!labelPositions[usage.start]) {
                    // The position is occupied by a previous declaration's endlabel,
                    // not by this declaration's own label (a self-usage of the LHS):
                    // append the require instead of dropping it.
                    injection.content += `/*#require ${requireName}#*/`;
                }
                if (this._globalContainer) {
                    // The unit is the component (a kept tail stays after the
                    // reference) or the full chain (a container function is a unit
                    // under its full name).
                    var unit = keptTail ? usage.left : usage.cname;
                    var key = this._componentNames.getKey(unit, this._debugMode);
                    injection.replace = `${this._globalContainer}['${key}']`;
                    injection.replaceEnd = keptTail ? usage.leftEnd : usage.end;
                }
            }
        });
        if (this._globalContainer && componentInFile) {
            // The root object gets a number and a fill right after its `var`
            // declaration: R['N'] = Root;. The fill is PREPENDED at the position:
            // when it shares the position with the next line's declaration label,
            // prepending keeps it in the file's base code, outside the label
            // region (so it survives label selection).
            var rootName = componentInFile.cname.split('.')[0];
            variables.forEach((variable) => {
                if (variable.name === rootName) {
                    var key = this._componentNames.getKey(rootName, this._debugMode);
                    var position = this._endOfLine(code, variable.end);
                    if (variable.end === code.length) {
                        code += '\n';
                    }
                    var injection = this._getInjection(injections, position);
                    injection.content = `${this._globalContainer}['${key}'] = ${rootName};\n` + injection.content;
                }
            });
        }
        Object.keys(injections).map((position) => {
            var injection = injections[position];
            return {
                position: Number(position),
                content: injection.content,
                replace: injection.replace,
                replaceEnd: injection.replaceEnd
            };
        }).sort((item1, item2) => {
            return item2.position - item1.position;
        }).forEach(({position, content, replace, replaceEnd}) => {
            code = code.substr(0, position) + content + replace + (replace ? code.substr(replaceEnd) : code.substr(position));
        });
        return module.exports.DressCode.superclass._parseCode.call(this, code, fname);
    },

    _createBuilder: function(fname) {
        var components = this._componentsForDir[path.dirname(fname)];
        var componentInFile = components.byfname[fname];
        var privatePrefix = componentInFile ? componentInFile.cname.replace(/\./g, '_') : null;
        return new Builder(fname, components.bycname, componentInFile && componentInFile.indexfile, privatePrefix, this._debugMode ? null : this._privateNames, this._failOnErrors);
    },

    _makeComponentsForDir: function(dirname) {
        this._componentsForDir[dirname] = {
            byfname: Object.create(null),
            bycname: Object.create(null)
        };
        var fulllist = [];
        return this.getDresscodeFileContent(dirname).then((dependencies) => {
            return Promise.all(dependencies.map((dependency) => {
                return this.getComponentsInDir(dependency).then((list) => {
                    list.forEach((item) => {
                        // A cname reached through two different library paths (e.g. the same
                        // npm package, its nested and its hoisted copy) means a broken layout:
                        // fail instead of a silent last-wins. The same path listed twice in
                        // .dresscode resolves to the same objects (getComponentsInDir cache)
                        // and is skipped.
                        var existing = this._componentsForDir[dirname].bycname[item.cname];
                        if (existing && existing !== item) {
                            throw new Error(`DressCode: duplicate cname "${item.cname}": ${existing.fname} and ${item.fname}. The same library is probably reachable through several paths in .dresscode — keep only one.`);
                        }
                        this._componentsForDir[dirname].byfname[item.fname] = item;
                        this._componentsForDir[dirname].bycname[item.cname] = item;
                        fulllist.push(item);
                    });
                });
            }));
        }).then(() => {
            return fulllist;
        });
    },

    _makeComponentsInDir: function(dirname, prefix) {
        prefix = prefix || '';
        return readdir(dirname).then((items) => {
            var list = [];
            return Promise.all(items.map((item) => {
                var fullname = path.resolve(dirname, item);
                if (item === 'index.js' && prefix) {
                    list.push({
                        fname: fullname,
                        cname: prefix,
                        indexfile: prefix.indexOf('.') > -1 ? '../index.js' : null
                    });
                } else if (/^[A-Z]/.test(item)) {
                    return stat(fullname).then((stat) => {
                        if (stat.isFile() && /^[A-Za-z0-9]+\.js$/.test(item) && prefix) {
                            list.push({
                                fname: fullname,
                                cname: `${prefix}.${item.substring(0, item.length - 3)}`,
                                indexfile: 'index.js'
                            });
                        } else if (stat.isDirectory() && /^[A-Za-z0-9]+$/.test(item)) {
                            return this._makeComponentsInDir(fullname, (prefix ? prefix + '.' : '') + item).then((subcomponents) => {
                                list.push(...subcomponents);
                            });
                        }
                    });
                }
            })).then(() => {
                return list;
            });
        }).catch((err) => {
            if (err.code === 'ENOENT') {
                return [];
            } else {
                throw err;
            }
        });
    }
});
