var esprima = require('esprima-next');

exports.parse = function(code) {
    var usages = {};
    var declarations = [];
    var variables = [];
    var error = null;

    try {
        var ast = esprima.parseScript(code, {range: true}, (node) => {
            if (node.type === 'MemberExpression') {
                var usage = prepareUsage(node);
                if (usage && (!usages[usage.start] || usages[usage.start].cname.length < usage.cname.length)) {
                    usages[usage.start] = usage;
                }
            }
        });
    } catch (err) {
        // A syntax error makes the partial visitor results untrustworthy: the file
        // is passed through unprocessed (empty map), so the user meets the parse
        // error in the build output and notices it there.
        error = err;
        usages = {};
    }

    if (ast) {
        ast.body.forEach((node) => {
            var leftPart = usages[node.range[0]];
            if (node.type === 'ExpressionStatement' && leftPart) {
                declarations.push({
                    start: node.range[0],
                    end: node.range[1],
                    leftPart: leftPart
                });
            } else if (node.type === 'VariableDeclaration') {
                // Top-level `var` declarators, each with the statement range:
                // used to place the global-container root fill after the line.
                node.declarations.forEach((declarator) => {
                    if (declarator.id.type === 'Identifier') {
                        variables.push({
                            name: declarator.id.name,
                            start: node.range[0],
                            end: node.range[1]
                        });
                    }
                });
            } else if (node.type === 'ExpressionStatement' && node.expression.type === 'AssignmentExpression' && node.expression.left.type === 'Identifier') {
                variables.push({
                    name: node.expression.left.name,
                    start: node.range[0],
                    end: node.range[1]
                });
            }
        });
    }

    return {
        usages: Object.keys(usages).map((key) => {
            return usages[key];
        }),
        declarations: declarations,
        variables: variables,
        error: error
    };
};

function prepareUsage(node) {
    if (!node.computed || (node.computed && node.property.type === 'Literal' && typeof node.property.value === 'string')) {
        var leftPart = prepareLeftPartOfUsage(node);
        if (leftPart) {
            var rightPart = node.computed ? node.property.value : node.property.name;
            return {
                cname: leftPart + (node.computed ? `['${rightPart}']` : `.${rightPart}`),
                left: leftPart,
                right: rightPart,
                start: node.range[0],
                // The full chain end and the object end: the rename replaces the
                // whole chain, or just the object when the tail is kept.
                end: node.range[1],
                leftEnd: node.object.range[1]
            };
        }
    }
    return '';
}

function prepareLeftPartOfUsage(node) {
    if (node.object.type === 'Identifier') {
        return node.object.name;
    } else if (node.object.type === 'MemberExpression') {
        var leftPart = prepareUsage(node.object);
        if (/^[A-Z]/.test(leftPart.right)) {
            return leftPart && leftPart.cname;
        }
    }
    return null;
}
