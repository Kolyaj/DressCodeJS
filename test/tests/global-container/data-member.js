//=== /js-dev/index.js
var c = Foo.Data.count;

//=== /js-dev/.dresscode
//: ../js-libs

//=== /js-libs/Foo/index.js
var Foo = {};

//=== /js-libs/Foo/Data.js
Foo.Data = {};
Foo.Data.count = 0;

//=== /js-libs/.dresscode
//: .

//===
var R = typeof R === 'undefined' ? {} : R;
var Foo = {};
R['Foo'] = Foo;
R['Foo.Data'] = {};
R['Foo.Data.count'] = 0;
var c = R['Foo.Data.count'];