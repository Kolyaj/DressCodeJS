//=== /js-dev/index.js
console.log(Foo.VERSION);

//=== /js-dev/.dresscode
//: ../js-libs

//=== /js-libs/Foo/index.js
var Foo = {};
Foo.VERSION = '1.0.0';

//=== /js-libs/.dresscode
//: .

//===
var R = typeof R === 'undefined' ? {} : R;
var Foo = {};
R['Foo'] = Foo;
R['Foo'].VERSION = '1.0.0';
console.log(R['Foo'].VERSION);
