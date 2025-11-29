importScripts('pako.min.js');
onmessage = function(e) {
	if(e.data.buffer){
		console.time();
		console.log("packing", e.data);
		var packed = pako.deflate(e.data.buffer,{level:2, strategy:0});
		console.log("packed", e.data.id);
		packed = pako.deflate(packed,{level:2, strategy:0});
		console.log("double packed", e.data.id);
		postMessage({id:e.data.id, buffer: packed});
		console.log("result sended", e.data.id);	
		console.timeEnd();
	}
}