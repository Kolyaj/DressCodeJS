var iclass = require('iclass');

// Registry of the units renamed to the global container (ADR 0001/0003).
// Names are stored normalized: computed access Foo['bar'] is the same unit as
// Foo.bar, so both spellings resolve to one number. Mirrors PrivateNames.
module.exports.ComponentNames = iclass.create({
    constructor: function() {
        module.exports.ComponentNames.superclass.constructor.apply(this, arguments);
        this._names = [];
    },

    setDict: function(names) {
        this._names = names.slice(0);
    },

    getDict: function() {
        return this._names.slice(0);
    },

    normalize: function(name) {
        return name.replace(/\['([^']*)'\]/g, '.$1');
    },

    getKey: function(name, debugMode) {
        var normalized = this.normalize(name);
        var index = this._names.indexOf(normalized);
        if (index === -1) {
            index = this._names.length;
            this._names.push(normalized);
        }
        return debugMode ? normalized : index.toString(36);
    }
});
