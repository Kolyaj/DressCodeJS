//=== /js-dev/index.js
Foo.App.helper();

//=== /js-dev/.dresscode
//: ../js-libs

//=== /js-libs/Foo/index.js
var Foo = {};

//=== /js-libs/Foo/App.js
Foo.App = function() {};
Foo.App.helper = function() {};

//=== /js-libs/.dresscode
//: .

//===
var R = typeof R === 'undefined' ? {} : R;
var Foo = {};
R['Foo'] = Foo;
R['Foo.App'] = function() {};
R['Foo.App.helper'] = function() {};
R['Foo.App.helper']();