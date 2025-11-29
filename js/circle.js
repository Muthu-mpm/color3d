//Copyright© SimplyColor3D 2018 
//Unitary circle
Circle = function(gl) {
    this.BufferVertex = gl.createBuffer();
    this.BufferIndex = gl.createBuffer();
    

    var segments = 20;
    var data =[];
    var indexData =[];


    data.push(0);
    data.push(0);
    data.push(0);

    data.push(0);
    data.push(0);
    data.push(1);

    data.push(0);
    data.push(0);

    indexData.push(0);
    
    for (let segmentsNumber = 0; segmentsNumber <= segments; segmentsNumber++)
    {
        var phi = segmentsNumber * 2 * Math.PI / segments;
        var sinPhi = Math.sin(phi);
        var cosPhi = Math.cos(phi);

        var x = cosPhi;
        var y = sinPhi;
        var u = x;
        var v = y;

        data.push(x);
        data.push(y); 
        data.push(0); 

        data.push(0);
        data.push(0);
        data.push(1);
            
        data.push(u);
        data.push(v);
    
        indexData.push(segmentsNumber+1);
    }

	this.numTriangles = indexData.length;


    this.BufferVertex.numItems = data.length;
    this.BufferVertex.itemSize = segments + 2;

    this.BufferIndex.numItems = indexData.length;
    this.BufferIndex.itemSize = 1;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferVertex);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);


    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndex);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indexData), gl.STATIC_DRAW);


    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
};

Circle.prototype.draw = function(gl, vertexLocation, normalLocation, textureLocation){

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndex);

    //Set attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferVertex);  
    if(vertexLocation != -1) gl.vertexAttribPointer(vertexLocation, 3, gl.FLOAT, false, 32, 0);
    if(normalLocation != -1) gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, 32, 12);
    if(textureLocation != -1) gl.vertexAttribPointer(textureLocation, 2, gl.FLOAT, false, 32, 24);

    //Draw quad
    gl.drawElements(gl.TRIANGLE_FAN, this.numTriangles, gl.UNSIGNED_SHORT, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
}

Circle.prototype.drawWired = function(gl, vertexLocation, normalLocation, textureLocation){

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndex);

    //Set attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferVertex);  
    if(vertexLocation != -1) gl.vertexAttribPointer(vertexLocation, 3, gl.FLOAT, false, 32, 0);
    if(normalLocation != -1) gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, 32, 12);
    if(textureLocation != -1) gl.vertexAttribPointer(textureLocation, 2, gl.FLOAT, false, 32, 24);

    //Draw quad
    //byte is two to jump the first entral point of the circle
    gl.drawElements(gl.LINE_LOOP, this.numTriangles - 1, gl.UNSIGNED_SHORT, 2);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
}