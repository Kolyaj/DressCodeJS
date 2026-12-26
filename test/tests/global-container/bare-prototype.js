//=== /js-dev/index.js
Foo.App.prototype;

//=== /js-dev/.dresscode
//: ../js-libs

//=== /js-libs/Foo/index.js
var Foo = {};

//=== /js-libs/Foo/App.js
Foo.App = function() {};

//=== /js-libs/.dresscode
//: .

//===
var R = typeof R === 'undefined' ? {} : R;
var Foo = {};
R['Foo'] = Foo;
R['Foo.App'] = function() {};
R['Foo.App'].prototype;