//=== /js-dev/index.js
var a = new Foo.App();
a.helper();
Foo.App.prototype;

//=== /js-dev/.dresscode
//: ../js-libs

//=== /js-libs/Foo/index.js
var Foo = {};

//=== /js-libs/Foo/App.js
Foo.App = function() {};
Foo.App.prototype.helper = function() {};

//=== /js-libs/.dresscode
//: .

//===
var R = typeof R === 'undefined' ? {} : R;
var Foo = {};
R['Foo'] = Foo;
R['Foo.App'] = function() {};
R['Foo.App'].prototype.helper = function() {};
var a = new R['Foo.App']();
a.helper();
R['Foo.App'].prototype;
