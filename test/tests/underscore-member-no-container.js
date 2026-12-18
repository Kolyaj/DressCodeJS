//=== /js-libs/Foo/Bar.js
Foo.Bar = function() {};
Foo.Bar._count = 0;
Foo.Bar._helper = function() { return this._count; };
Foo.Bar._init.run();

//=== /js-libs/Foo/index.js
var Foo = {};

//=== /js-libs/.dresscode
//: .

//===
var Foo = {};
Foo.Bar = function() {};
Foo.Bar._count = 0;
Foo.Bar._helper = function() { return this._count; };
Foo.Bar._init.run();
