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
var esprima = require('esprima-next');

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
        if (!injections[position]) {
            injections[position] = {content: '', replace: '', replaceEnd: null};
        }
        return injections[position];
    },

    _endOfLine: function(code, position) {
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
            this._internalFiles[this._guardPath] = this._guardCode;
            if (fname !== this._guardPath) {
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
                requireName = usage.cname;
                cname = this._componentNames.normalize(usage.cname);
                if (!components.bycname[cname]) {
                    cname = usage.left;
                    keptTail = true;
                }
            } else if (/^[A-Z]/.test(usage.right) && !components.bycname[usage.cname] && /^[A-Z0-9_]+$/.test(usage.right)) {
                cname = usage.left;
                requireName = usage.left;
                keptTail = true;
            } else {
                cname = this._componentNames.normalize(usage.cname);
                requireName = usage.cname;
                keptTail = false;
            }
            if (components.bycname[cname]) {
                var injection = this._getInjection(injections, usage.start);
                if (!injection.content) {
                    injection.content = `/*#require ${requireName}#*/`;
                } else if (!labelPositions[usage.start]) {
                    injection.content += `/*#require ${requireName}#*/`;
                }
                if (this._globalContainer) {
                    var unit = keptTail ? usage.left : usage.cname;
                    var key = this._componentNames.getKey(unit, this._debugMode);
                    injection.replace = `${this._globalContainer}['${key}']`;
                    injection.replaceEnd = keptTail ? usage.leftEnd : usage.end;
                }
            } else if (this._globalContainer && /^[_$]/.test(usage.right) && components.bycname[usage.left]) {
                var memberInjection = this._getInjection(injections, usage.start);
                memberInjection.replace = `${this._globalContainer}['${this._componentNames.getKey(usage.left, this._debugMode)}']`;
                memberInjection.replaceEnd = usage.leftEnd;
            }
        });
        if (this._globalContainer && componentInFile) {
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
                        var existing = this._componentsForDir[dirname].bycname[item.cname];
                        if (existing && existing !== item) {
                            throw new Error(`DressCode: duplicate cname "${item.cname}": ${existing.fname} and ${item.fname}. The same library is probably reachable through several paths in .dresscode — keep only one.`);
                        }
                        if (!item.method) {
                            this._componentsForDir[dirname].byfname[item.fname] = item;
                        }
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
                    return this._makeComponentMethods(fullname, prefix).then((methods) => {
                        list.push(...methods);
                    });
                } else if (/^[A-Z]/.test(item)) {
                    return stat(fullname).then((stat) => {
                        if (stat.isFile() && /^[A-Za-z0-9]+\.js$/.test(item) && prefix) {
                            var cname = `${prefix}.${item.substring(0, item.length - 3)}`;
                            list.push({
                                fname: fullname,
                                cname: cname,
                                indexfile: 'index.js'
                            });
                            return this._makeComponentMethods(fullname, cname).then((methods) => {
                                list.push(...methods);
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
    },

    _makeComponentMethods: function(fname, cname) {
        return readFile(fname, 'utf8').then((code) => {
            var methods = [];
            var ast;
            try {
                ast = esprima.parseScript(code);
            } catch (err) {
                return methods;
            }
            ast.body.forEach((node) => {
                if (node.type === 'ExpressionStatement' && node.expression.type === 'AssignmentExpression' && node.expression.left.type === 'MemberExpression') {
                    var segments = this._memberChainSegments(node.expression.left);
                    if (segments) {
                        var owner = segments.slice(0, -1).join('.');
                        var last = segments[segments.length - 1];
                        if (owner === cname && !/^[A-Z_$]/.test(last)) {
                            methods.push({
                                fname: fname,
                                cname: `${owner}.${last}`,
                                method: true
                            });
                        }
                    }
                }
            });
            return methods;
        }).catch(() => {
            return [];
        });
    },

    _memberChainSegments: function(node) {
        var segments = [];
        var current = node;
        while (current.type === 'MemberExpression') {
            if (current.computed) {
                if (current.property.type !== 'Literal' || typeof current.property.value !== 'string') {
                    return null;
                }
                segments.push(current.property.value);
            } else {
                segments.push(current.property.name);
            }
            current = current.object;
        }
        if (current.type !== 'Identifier') {
            return null;
        }
        segments.push(current.name);
        return segments.reverse();
    }
});
