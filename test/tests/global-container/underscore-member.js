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
var R = typeof R === 'undefined' ? {} : R;
var Foo = {};
R['Foo'] = Foo;
R['Foo.Bar'] = function() {};
R['Foo.Bar']._count = 0;
R['Foo.Bar']._helper = function() { return this._count; };
R['Foo.Bar']._init.run();
