//=== /js-libs/Foo/Bar.js
Foo.Bar = {};
Foo.Bar._dot = 0;
Foo.Bar['_computed'] = 1;
alert(Foo.Bar['_helper']);

//=== /js-libs/Foo/index.js
var Foo = {};

//=== /js-libs/.dresscode
//: .

//===
var R = typeof R === 'undefined' ? {} : R;
var Foo = {};
R['Foo'] = Foo;
R['Foo.Bar'] = {};
R['Foo.Bar']._dot = 0;
R['Foo.Bar']['_computed'] = 1;
alert(R['Foo.Bar']['_helper']);
