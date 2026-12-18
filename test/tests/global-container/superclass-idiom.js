//=== /js-libs/Foo/Bar.js
Foo.Bar = function() {};
var ctor = Foo.Bar;
ctor.superclass = Foo.Baz.prototype;
Foo.Bar.superclass.constructor.apply(this, arguments);

//=== /js-libs/Foo/Baz.js
Foo.Baz = function() {};

//=== /js-libs/Foo/index.js
var Foo = {};

//=== /js-libs/.dresscode
//: .

//===
var R = typeof R === 'undefined' ? {} : R;
var Foo = {};
R['Foo'] = Foo;
R['Foo.Baz'] = function() {};
R['Foo.Bar'] = function() {};
var ctor = R['Foo.Bar'];
ctor.superclass = R['Foo.Baz'].prototype;
R['Foo.Bar'].superclass.constructor.apply(this, arguments);