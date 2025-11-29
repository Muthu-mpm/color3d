//Copyright© SimplyColor3D 2018 
//Unitary quad
Quad = function(gl) {
    this.BufferVertex = gl.createBuffer();
    this.BufferIndex = gl.createBuffer();
    var vertexData = [
                0.0, 0.0, 0.0, 0.0, 0.1, 0.0, 0.0,// (x, y), (nx, ny, nz), (s, t)...
                1.0, 0.0, 0.0, 0.0, 0.1, 1.0, 0.0,
                1.0, 1.0, 0.0, 0.0, 0.1, 1.0, 1.0,
                0.0, 1.0, 0.0, 0.0, 0.1, 0.0, 1.0
                ];
    var indexes = [0,1,2,0,2,3];
	this.numTriangles = indexes.length;


    this.BufferVertex.numItems = vertexData.length;
    this.BufferVertex.itemSize = 4;

    this.BufferIndex.numItems = indexes.length;
    this.BufferIndex.itemSize = 1;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferVertex);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertexData), gl.STATIC_DRAW);


    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndex);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indexes), gl.STATIC_DRAW);


    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
};

Quad.prototype.draw = function(gl, vertexLocation, normalLocation, textureLocation){

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndex);

    //Set attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferVertex);  
    if(vertexLocation != -1) gl.vertexAttribPointer(vertexLocation, 2, gl.FLOAT, false, 28, 0);
    if(normalLocation != -1) gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, 28, 8);
    if(textureLocation != -1) gl.vertexAttribPointer(textureLocation, 2, gl.FLOAT, false, 28, 20);

    //Draw quad
    gl.drawElements(gl.TRIANGLES, this.numTriangles, gl.UNSIGNED_SHORT, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
}
//Copyright© SimplyColor3D 2018 
//Unitary quad
UQuad = function (gl, vertex,indices) {
    this.BufferVertex = gl.createBuffer();
    this.BufferIndex = gl.createBuffer();

    var vertexData = vertex;
    //[
    //    0.0, 0.0, 0.0, 0.0, 0.1, 0.0, 0.0,// (x, y), (nx, ny, nz), (s, t)...
    //    1.0, 0.0, 0.0, 0.0, 0.1, 1.0, 0.0,
    //    1.0, 1.0, 0.0, 0.0, 0.1, 1.0, 1.0,
    //    0.0, 1.0, 0.0, 0.0, 0.1, 0.0, 1.0
    //];
    var indexes = indices;// GetIndexdata(vertexData.length/8); // [0, 1, 2, 0, 2, 3];
    this.numTriangles = indexes.length;


    this.BufferVertex.numItems = vertexData.length;
    this.BufferVertex.itemSize = 4;

    this.BufferIndex.numItems = indexes.length;
    this.BufferIndex.itemSize = 1;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferVertex);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertexData), gl.STATIC_DRAW);


    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndex);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indexes), gl.STATIC_DRAW);


    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    function GetIndexdata(counter) {
        var indices = [];
        var k1, k2;
        var stackCount = counter;
        var sectorCount = counter;
        for (var i = 0; i < stackCount; ++i) {
           
                    indices.push(i);
        }
        return indices;

    }
    function GetVertexdata(width, height) {
        var MAX_T = width;
        var MAX_S = height;
        var vertices = [];

        var stepu = 1 / width;

        var stepv = 1 / height;
        var valu, valv;

        for (var iT = 0; iT <= MAX_T; ++iT) {

            valu = iT * stepu;
            var t = 1.0 - iT / MAX_T;
            for (var iS = 0; iS <= MAX_S; ++iS) {
                valv = iS * stepv;
                vertices.push(valu);
                vertices.push(valv);
                vertices.push(0);
                vertices.push(0);
                vertices.push(0);
                vertices.push(iS / MAX_S);
                vertices.push(t);
                //var pos = vec3.create(), norm = vec3.create(), tex = vec3.create();
                //var fs = 2 * Math.PI * iS / (MAX_S - 1);
                //pos[0] = valu;
                //pos[1] = valv;
                //pos[2] = 0;
                //// texture coordinate
                //tex[0] = iS / MAX_S; // s
                //tex[1] = t; //t
                //var vert = new Vertex(pos, norm, tex);
                //vertices.push(vert);
            }
        }
        return vertices;

    }
};

UQuad.prototype.draw = function (gl, vertexLocation, normalLocation, textureLocation) {

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndex);

    //Set attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferVertex);
    if (vertexLocation != -1) gl.vertexAttribPointer(vertexLocation, 2, gl.FLOAT, false, 28, 0);
    if (normalLocation != -1) gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, 28, 8);
    if (textureLocation != -1) gl.vertexAttribPointer(textureLocation, 2, gl.FLOAT, false, 28, 20);


    //Draw quad
    gl.drawElements(gl.TRIANGLES, this.numTriangles, gl.UNSIGNED_SHORT, 0);
   // gl.drawElements(gl.POINTS, this.numTriangles, gl.UNSIGNED_SHORT, 0);
    

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
}
//Unitary quad
UVQuad = function (gl,width,height) {
    this.BufferVertex = gl.createBuffer();
    this.BufferIndex = gl.createBuffer();
    this.MAX_T = width;
    this.MAX_S = height;
    var vertexData = GetVertexdata(width, height);
    //[
    //    0.0, 0.0, 0.0, 0.0, 0.1, 0.0, 0.0,// (x, y), (nx, ny, nz), (s, t)...
    //    1.0, 0.0, 0.0, 0.0, 0.1, 1.0, 0.0,
    //    1.0, 1.0, 0.0, 0.0, 0.1, 1.0, 1.0,
    //    0.0, 1.0, 0.0, 0.0, 0.1, 0.0, 1.0
    //];
    var indexes = GetIndexdata(width, height); // [0, 1, 2, 0, 2, 3];
    this.numTriangles = indexes.length;


    this.BufferVertex.numItems = vertexData.length;
    this.BufferVertex.itemSize = 4;

    this.BufferIndex.numItems = indexes.length;
    this.BufferIndex.itemSize = 1;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferVertex);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertexData), gl.STATIC_DRAW);


    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndex);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indexes), gl.STATIC_DRAW);


    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    function GetIndexdata(_width, _height) {
        var indices = [];
        var k1, k2;
        var stackCount = _width;
        var sectorCount = _height ;
        for (var i = 0; i < stackCount; ++i) {
            k1 = i * (sectorCount + 1);     // beginning of current stack
            k2 = k1 + sectorCount + 1;      // beginning of next stack

            for (var j = 0; j < sectorCount; ++j, ++k1, ++k2) {


                {
                    indices.push(k1);
                    indices.push(k2);
                    indices.push(k1 + 1);
                }

                {
                    indices.push(k1 + 1);
                    indices.push(k2);
                    indices.push(k2 + 1);

                }
            }
        }
        return indices;

    }
    function GetVertexdata(width, height) {
        var MAX_T = width;
        var MAX_S = height;
        var vertices = [];

        var stepu = 1 / width;

        var stepv = 1 / height;
        var valu, valv;

        for (var iT = 0; iT <= MAX_T; ++iT) {

            valu =  iT * stepu;
            var t = 1.0 - iT / MAX_T;
            for (var iS = 0; iS <= MAX_S; ++iS) {
                valv =  iS * stepv;
                vertices.push(valu);
                vertices.push(valv);
                vertices.push(0);
                vertices.push(0);
                vertices.push(0);
                vertices.push(iS / MAX_S);
                vertices.push(t);
                //var pos = vec3.create(), norm = vec3.create(), tex = vec3.create();
                //var fs = 2 * Math.PI * iS / (MAX_S - 1);
                //pos[0] = valu;
                //pos[1] = valv;
                //pos[2] = 0;
                //// texture coordinate
                //tex[0] = iS / MAX_S; // s
                //tex[1] = t; //t
                //var vert = new Vertex(pos, norm, tex);
                //vertices.push(vert);
            }
        }
        return vertices;
       
    }
};

UVQuad.prototype.draw = function (gl, vertexLocation, normalLocation, textureLocation) {

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndex);

    //Set attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferVertex);
    if (vertexLocation != -1) gl.vertexAttribPointer(vertexLocation, 2, gl.FLOAT, false, 28, 0);
    if (normalLocation != -1) gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, 28, 8);
    if (textureLocation != -1) gl.vertexAttribPointer(textureLocation, 2, gl.FLOAT, false, 28, 20);


    //Draw quad
    gl.drawElements(gl.TRIANGLES, this.numTriangles, gl.UNSIGNED_SHORT, 0);
   // gl.drawElements(gl.LINES, this.numTriangles, gl.UNSIGNED_SHORT, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
}