//=== /js-dev/index.js
var s = Foo.Bar.superclass;

//=== /js-dev/.dresscode
//: ../js-libs

//=== /js-libs/Foo/index.js
var Foo = {};

//=== /js-libs/Foo/Bar.js
Foo.Bar = function() {};

//=== /js-libs/.dresscode
//: .

//===
var R = typeof R === 'undefined' ? {} : R;
var Foo = {};
R['Foo'] = Foo;
R['Foo.Bar'] = function() {};
var s = R['Foo.Bar'].superclass;