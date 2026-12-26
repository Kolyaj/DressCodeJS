//=== /js-dev/index.js
My.Methods['my.method']();

//=== /js-dev/.dresscode
//: ../js-libs

//=== /js-libs/My/index.js
var My = {};

//=== /js-libs/My/Methods.js
My.Methods = {};
My.Methods['my.method'] = function() {};

//=== /js-libs/.dresscode
//: .

//===
var R = typeof R === 'undefined' ? {} : R;
var My = {};
R['My'] = My;
R['My.Methods'] = {};
R['My.Methods.my.method'] = function() {};
R['My.Methods.my.method']();
