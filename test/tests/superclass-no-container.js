//=== /js-libs/Foo/Bar.js
Foo.Bar = function() {};
var ctor = Foo.Bar;
ctor.superclass = Foo.Baz.prototype;
Foo.Bar.superclass = Foo.Baz.prototype;
Foo.Bar.superclass.constructor.apply(this, arguments);

//=== /js-libs/Foo/Baz.js
Foo.Baz = function() {};

//=== /js-libs/Foo/index.js
var Foo = {};

//=== /js-libs/.dresscode
//: .

//===
var Foo = {};
Foo.Baz = function() {};
Foo.Bar = function() {};
var ctor = Foo.Bar;
ctor.superclass = Foo.Baz.prototype;
Foo.Bar.superclass = Foo.Baz.prototype;
Foo.Bar.superclass.constructor.apply(this, arguments);