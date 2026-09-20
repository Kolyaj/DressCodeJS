//=== /js-dev/index.js
Foo.bar();
//#imports

//=== /js-dev/.dresscode
//: ../js-libs

//=== /js-libs/Foo/index.js
var Foo = {};
Foo.bar = function() {};

//=== /js-libs/.dresscode
//: .

//===
R['Foo.bar']();
var R = typeof R === 'undefined' ? {} : R;
var Foo = {};
R['Foo'] = Foo;
R['Foo.bar'] = function() {};
