//=== /js-libs/Foo/Array.js
Foo.Array = function() {};
Foo.Array.superclass = Foo.Base.prototype;
Foo.Array.superclass.constructor.call(this);

//=== /js-libs/Foo/Base.js
Foo.Base = function() {};

//=== /js-libs/Foo/index.js
var Foo = {};

//=== /js-libs/.dresscode
//: .

//===
var R = typeof R === 'undefined' ? {} : R;
var Foo = {};
R['Foo'] = Foo;
R['Foo.Array'] = function() {};
R['Foo.Base'] = function() {};
R['Foo.Array'].superclass = R['Foo.Base'].prototype;
R['Foo.Array'].superclass.constructor.call(this);