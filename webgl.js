//WebGL variables
var canvas;
var gl;


//Window
var WindowWidth, WindowHeight, ncp = 0.1, fcp = 20;

var perspectiveMatrix, orthoMatrix = makeOrtho(0.0, 1.0, 0.0, 1.0, -1.0, 1.0);

var shTexture, shaderNormal, shaderTextureFS, shaderFlatColor, shaderPaint, shaderPicking, shaderPaint2, shaderFillPaint, ImgBrushShader; //Shaders
var quad = null, OBJobject = null, circle = null, uvquad=null;
var normalOverMouse = null, prevNormalOverMouse = null;
var mouseTexU = 500, mouseTexV = 500;

//Object transformation
var translate = new Vector3D(0.0, 0.0, 0.0);
var Texturetranslate = new Vector3D(0.0, 0.0, 0.0);
var scale = 1.0;
var stampscale = 1 / (50 / 100);
var stampRotation = 0.0;
//Mouse
var pressed = -1;
var lastx, lasty;
var prevx, prevy;
var quaternion = new Quaternion(0.0, 0.0, 0.0, 1.0), q2 = new Quaternion(0.0, 0.0, 0.0, 1.0);
var Texturequaternion = new Quaternion(0.0, 0.0, 0.0, 1.0), Textureq2 = new Quaternion(0.0, 0.0, 0.0, 1.0);
var shiftKey = false;
var altKey = false;
var ctrlKey = false;
var imageTexture = new Image(), imageBlur;
var imageTextureBrush = new Image();
var Snap = new Image();
var Brush;
var uquad;
var snapPick = 0.0;

//buffers for texture for the framebuffers
var m_fboPicking = null;
var m_projTexture = null;
var m_projTextureImg = null;
var m_UVTexture = null;
var m_NormalCoordinates = null;
var m_renderbuffer = null;

//history
var historyData=[];
var historyPointer = -1;
var historySize=0;
var historyWorker;
var curx = 0.0;
var cury = 0.0;
var stickers = [];
var Snaptex;  
var ClockWise = false;
Sticker = function () {
    this.Perspective = mat4.create();
    this.ModelMat = Matrix.I(4);
}
// shim layer with setTimeout fallback
window.requestAnimFrame = (function(){
  return  window.requestAnimationFrame       ||
          window.webkitRequestAnimationFrame ||
          window.mozRequestAnimationFrame    ||
          function( callback ){
            window.setTimeout(callback, 1000 / 30);
          };
})();

function updateModelView()
{
    var trans2 = Matrix.glTranslate($V([translate.x, translate.y, -3.0 + translate.z]));
    var scaleMat = Matrix.glScale($V([scale, scale, scale]));
	if (quaternion == null)
		quaternion = new Quaternion(0.0, 0.0, 0.0, 1.0);
    quaternion.normalize();
    var RotarioMat = quaternion.toMat4();
    uModelMatrix = trans2.x(RotarioMat.x(scaleMat));


	
	if (OBJobject.mesh != null)
	{
		var b = OBJobject.mesh.boundingBox;
		var transCenter = Matrix.glTranslate($V([-0.5 * (b.xmax + b.xmin), -0.5 * (b.ymax + b.ymin), -0.5 * (b.zmax + b.zmin)]));
		var maxLength = b.xmax - b.xmin;
		if (b.ymax - b.ymin > maxLength)
			maxLength = b.ymax - b.ymin;
		if (b.zmax - b.zmin > maxLength)
			maxLength = b.zmax - b.zmin;
		var factor = 1.0 / maxLength;
		var scaleUnit   = Matrix.glScale($V([factor, factor, factor]));
		
		uModelMatrix = uModelMatrix.x(scaleUnit.x(transCenter));
		
	}
	
}

function renderObject()
{
  	gl.clearColor(0.15,0.15,0.15,1.0);
  	// Clear the canvas before we start drawing on it.
  	gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);


    //<Draw object normally>
    shaderNormal.bind(gl);
    gl.activeTexture(gl.TEXTURE0);
    enableAttributes(gl, shaderNormal, ["aVertexPos", "aNormalPosition", "aTexturePosition"]);

    //Set uniforms
    gl.uniformMatrix4fv(shaderNormal.getUniformLoc("uPMatrix"), false, new Float32Array(perspectiveMatrix.flatten()));
    var uViewMatrix = Matrix.I(4);
    gl.uniformMatrix4fv(shaderNormal.getUniformLoc("uViewMatrix"), false, new Float32Array(uViewMatrix.flatten()));

	
    //var rot = $M(RotarioMat);
	updateModelView();

    gl.uniformMatrix4fv(shaderNormal.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));
    gl.uniform1i(shaderNormal.getUniformLoc("light"), 0);
    gl.uniform1i(shaderNormal.getUniformLoc("textureEnable"), 1);
    gl.uniform1i(shaderNormal.getUniformLoc("tex"), 0);

    gl.activeTexture(gl.TEXTURE0);
    OBJobject.bindTexture();

     //Draw the object wireframe or not
    if(!menuText.wireframe){
    	OBJobject.draw(gl, shaderNormal.getAttLoc("aVertexPos"), shaderNormal.getAttLoc("aNormalPosition"), shaderNormal.getAttLoc("aTexturePosition"));
		OBJobject.drawEdges(gl, shaderNormal.getAttLoc("aVertexPos"), shaderNormal.getAttLoc("aNormalPosition"), shaderNormal.getAttLoc("aTexturePosition"));
	}
    else
    	OBJobject.drawWireframe(gl, shaderNormal.getAttLoc("aVertexPos"), shaderNormal.getAttLoc("aNormalPosition"), shaderNormal.getAttLoc("aTexturePosition"));

    disableAttributes(gl, shaderNormal, ["aVertexPos", "aNormalPosition", "aTexturePosition"]);


    //Shader for normals and points
    shaderFlatColor.bind(gl);

    enableAttributes(gl, shaderFlatColor, ["aVertexPos"]);

    gl.uniformMatrix4fv(shaderFlatColor.getUniformLoc("uPMatrix"), false, new Float32Array(perspectiveMatrix.flatten()));
    gl.uniformMatrix4fv(shaderFlatColor.getUniformLoc("uViewMatrix"), false, new Float32Array(uViewMatrix.flatten()));
    gl.uniformMatrix4fv(shaderFlatColor.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));
	
    if(menuText.vertex)
	{
    	gl.uniform3f(shaderFlatColor.getUniformLoc("color"), 1.0, 0.0, 0.0);
    	OBJobject.drawVertex(gl, shaderFlatColor.getAttLoc("aVertexPos"));
    }
    
    if(menuText.normal)
	{
    	gl.uniform3f(shaderFlatColor.getUniformLoc("color"), 0.0, 0.0, 1.0);
    	OBJobject.drawNormal(gl, shaderFlatColor.getAttLoc("aVertexPos"));
    }

    disableAttributes(gl, shaderFlatColor, ["aVertexPos"]);
	
	
	
}

function rgbToHex(r,g,b)
{
	return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1,7);
}
function stampSizeChange(value) {
    stampscale =1/( value /100);
    drawScene();
}
function stampRotationChange(value) {
    stampRotation = value;
}
//var response = "self.onmessage=function(e){postMessage('Worker: '+e.data);}";
var historyIdCounter=0;
historyWorker = new Worker('js/worker.js');

historyWorker.onmessage = function(e) {
  for(var i in historyData){
	  if(historyData[i].id==e.data.id){
		  historyData[i].compressed = "yes";
		  historyData[i].texture = e.data.buffer;
		  
		  if(i < historyPointer-5 && historyData[i*1+1].compressed=="no"){
			 var state = historyData[i*1+1];
			 state.compressed="progress";
			historyWorker.postMessage({id:state.id, buffer: state.texture});	  
		  }
	  }
  }
    if (!menuText.ImageBrush)
  console.log('Worker said: ', e.data);
};

function historyStore(){
	var historyTextureBuffer = OBJobject.getTextureBytes(gl);
	var state = {
		id: historyIdCounter++,
		camera:{
			quaternion:new Quaternion(quaternion.x, quaternion.y, quaternion.z, quaternion.w), 
			translate:new Vector3D(translate.x,translate.y,translate.z)
		},
		texture: historyTextureBuffer,
		compressed: "no"
	}

	while (historyData.length > historyPointer+1 && historyData.length>1) { historyData.pop(); }
	historyData.push(state);

	setTimeout(function(){
		var num = historyData.length-6;
		if(num<0)
			return;
		var state = historyData[num];
		if(state.compressed =="no"){
			state.compressed="progress";
			historyWorker.postMessage({id:state.id, buffer: state.texture});	
		}
	},0);

	
	historyPointer++;
	
}

function historyClear(){
	historyPointer=-1;
	historyData=[];
	historyStore();
}
function historyRestore(state){
	/*
	translate.x = state.camera.translate.x;
	translate.y = state.camera.translate.y;
	translate.z = state.camera.translate.z;
	quaternion.x = state.camera.quaternion.x;
	quaternion.y = state.camera.quaternion.y;
	quaternion.z = state.camera.quaternion.z;
	quaternion.w = state.camera.quaternion.w;
	updateModelView();
	*/
	if(state.compressed=="yes"){
		OBJobject.setTextureBytes(gl,pako.inflate(pako.inflate(state.texture)));	
	}else{
		OBJobject.setTextureBytes(gl,state.texture);	
	}
	
}
function historyUndo(){
	if(historyPointer>0){
		historyPointer--;
		historyRestore(historyData[historyPointer]);
	}
}
function historyRedo(){
	if(historyData.length-1>historyPointer){
		historyPointer++;
		historyRestore(historyData[historyPointer]);
	}
}

function SnapBounded(xx, yy) {
    //snapPick = -1;
    //return;
    var snapbuff = createTextureAndFramebuffer(gl, WindowWidth, WindowHeight);
    shaderNormal.bind(gl);
    gl.bindFramebuffer(gl.FRAMEBUFFER, snapbuff.fb);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

    gl.clearColor(500, 500, 500, 0);


    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    shaderNormal.bind(gl);

    gl.activeTexture(gl.TEXTURE0);

    enableAttributes(gl, shaderNormal, ["aVertexPos", "aNormalPosition", "aTexturePosition"]);

    //Set uniforms
    gl.uniformMatrix4fv(shaderNormal.getUniformLoc("uPMatrix"), false, new Float32Array(perspectiveMatrix.flatten()));
    var uViewMatrix = Matrix.I(4);
    gl.uniformMatrix4fv(shaderNormal.getUniformLoc("uViewMatrix"), false, new Float32Array(uViewMatrix.flatten()));

    updateModelView();
    gl.uniformMatrix4fv(shaderNormal.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));

    

    gl.uniform1i(shaderNormal.getUniformLoc("light"), menuText.light);
    gl.uniform1i(shaderNormal.getUniformLoc("textureEnable"), menuText.texture);
    gl.uniform1i(shaderNormal.getUniformLoc("tex"), 0);
    gl.uniform1i(shaderNormal.getUniformLoc("u_projectedTexture"), 1);
    gl.uniform1i(shaderNormal.getUniformLoc("snapTexture"), 2);
    gl.uniform1i(shaderNormal.getUniformLoc("PlaneDraw"), 0);
    if (menuText.ImageBrush) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1i(shaderNormal.getUniformLoc("TextureProjection"), 1);
        gl.uniform1i(shaderNormal.getUniformLoc("numstickers"), stickers.length);
        for (var i = 0; i < stickers.length; i++) {
            gl.uniformMatrix4fv(shaderNormal.getUniformLoc("_stickers[" + i + "].Perspective"), false, stickers[i].Perspective);
            gl.uniformMatrix4fv(shaderNormal.getUniformLoc("_stickers[" + i + "].Model"), false, stickers[i].ModelMat);
        }
    }
    gl.activeTexture(gl.TEXTURE0);
    OBJobject.bindTexture();
    gl.activeTexture(gl.TEXTURE1);
    OBJobject.bindBrush();
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, Snaptex);

    if (menuText.ImageBrush) {
        translate.z = -1.0;
        gl.disable(gl.DEPTH_TEST);
        var trans21 = Matrix.glTranslate($V([-2.0, -2.0, -3.0]));
        var scaleMat1 = Matrix.glScale($V([4.0, 4.0, 2.0]));
        var uModelMatrixplane = trans21.x(scaleMat1);
        gl.uniformMatrix4fv(shaderNormal.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrixplane.flatten()));
        gl.uniformMatrix4fv(shaderNormal.getUniformLoc("_stickers[0].Model"), false, new Float32Array(uModelMatrixplane.flatten()));


        gl.uniform1i(shaderNormal.getUniformLoc("PlaneDraw"), 1);
        uvquad.draw(gl, shaderNormal.getAttLoc("aVertexPos"), shaderNormal.getAttLoc("aNormalPosition"), shaderNormal.getAttLoc("aTexturePosition"));
        if (stickers.length == 1) {
            var stsnap = new Sticker();
            stsnap.Perspective = decalMat(vec3.fromValues(Texturetranslate.x - (0.5 / stampscale), Texturetranslate.y - (0.5 / stampscale), -3.0), stampRotation, 15);
            stsnap.ModelMat = new Float32Array(uModelMatrixplane.flatten());
            stickers.push(stsnap);

            stsnap = new Sticker();
            stsnap.Perspective = decalMat(vec3.fromValues(Texturetranslate.x - (0.5 / stampscale), Texturetranslate.y + ((0.5 / stampscale) + 1 / 15), -3.0), stampRotation, 15);
            stsnap.ModelMat = new Float32Array(uModelMatrixplane.flatten());
            stickers.push(stsnap);

            stsnap = new Sticker();
            stsnap.Perspective = decalMat(vec3.fromValues(Texturetranslate.x + ((0.5 / stampscale) + 1 / 15), Texturetranslate.y - (0.5 / stampscale), -3.0), stampRotation, 15);
            stsnap.ModelMat = new Float32Array(uModelMatrixplane.flatten());
            stickers.push(stsnap);

            stsnap = new Sticker();
            stsnap.Perspective = decalMat(vec3.fromValues(Texturetranslate.x + ((0.5 / stampscale) + 1 / 15), Texturetranslate.y + ((0.5 / stampscale) + 1 / 15), -3.0), stampRotation, 15);
            stsnap.ModelMat = new Float32Array(uModelMatrixplane.flatten());
            stickers.push(stsnap);

            stsnap = new Sticker();
            stsnap.Perspective = decalMat(vec3.fromValues(Texturetranslate.x + ((0.025 / stampscale)), Texturetranslate.y - ((0.5 / stampscale) + 1 / 15), -3.0), stampRotation, 15);
            stsnap.ModelMat = new Float32Array(uModelMatrixplane.flatten());
            stickers.push(stsnap);
        }
        else {
            stickers[1].Perspective = decalMat(vec3.fromValues(Texturetranslate.x - (0.5 / stampscale), Texturetranslate.y - (0.5 / stampscale), -3.0), stampRotation, 15);
            stickers[2].Perspective = decalMat(vec3.fromValues(Texturetranslate.x - (0.5 / stampscale), Texturetranslate.y + ((0.5 / stampscale) + 1 / 15), -3.0), stampRotation, 15);
            stickers[3].Perspective = decalMat(vec3.fromValues(Texturetranslate.x + ((0.5 / stampscale) + 1 / 15), Texturetranslate.y - (0.5 / stampscale), -3.0), stampRotation, 15);
            stickers[4].Perspective = decalMat(vec3.fromValues(Texturetranslate.x + ((0.5 / stampscale) + 1 / 15), Texturetranslate.y + ((0.5 / stampscale) + 1 / 15), -3.0), stampRotation, 15);
            stickers[5].Perspective = decalMat(vec3.fromValues(Texturetranslate.x + ((0.025 / stampscale)), Texturetranslate.y - ((0.625 / stampscale) + 1 / 15), -3.0), stampRotation, 15);
        }


        gl.disable(gl.BLEND);
    }
    var framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, snapbuff.tex, 0);
    var data = new Float32Array(1 * 1 * 4);
    gl.readPixels(xx, (WindowHeight - yy), 1, 1, gl.RGBA, gl.FLOAT, data);
    if (data[0] >= 100)
        snapPick = data[0] / 100;
    else
        snapPick = -1;
    gl.deleteFramebuffer(framebuffer);
}
function clickToPaint(xx,yy){

    if (menuText.ImageBrush) return;
    if (menuText.TexturedView) {
        //Paint in the user click
        //The actual position of the click in the screen. 
        //They are passed in the range [0,1]^2 to be able to scale themj depending of the size of the texture
        OBJobject.RendertoTexture2(gl, quad, shaderPaint2, WindowWidth, WindowHeight, xx / WindowWidth, (WindowHeight - yy) / WindowHeight, Brush);

    }
    else if (shiftKey == true) {
        //picking color

        renderObject();
        gl.flush();
        gl.readBuffer(gl.BACK);
        var val = new Uint8Array(4);
        gl.readPixels(xx, (WindowHeight - yy), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, val);
        console.log("color = ", val);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        Brush.brushColor = rgbToHex(val[0], val[1], val[2]);
        console.log("color = ", Brush.brushColor);

        brushColorControl.setValue(Brush.brushColor);
    }
    else if (menuText.fillMode) {
        /*
        //sketch for ray picking
      updateModelView();
      var x = (2.0 * xx) / WindowWidth - 1.0;
      var y = 1.0 - (2.0 * yy) / WindowHeight;
      var z = 1.0;
  
      var uViewMatrix = Matrix.I(4);	
      var ProjMat = perspectiveMatrix.x(uViewMatrix.x(uModelMatrix));
      var invProjMat =  ProjMat.inverse();
  	
  
  	
      var eye = new Vector3D(-uModelMatrix.elements[0][3],-uModelMatrix.elements[1][3],-uModelMatrix.elements[2][3])
      var p2 = invProjMat.multiply(Vector.create([x, y, 3, 1.0]));
      p2 = p2.multiply(1.0/p2.elements[3]);
      var dir = new Vector3D(p2.elements[0]-eye.x,p2.elements[1]-eye.y,p2.elements[2]-eye.z);
      dir = Vector3D.normalize(dir);
  	
      window.eye = eye;
      window.dir = dir;
  	
  
      //Ray_Triangle(.....)
       */

        function sign(p1, p2, p3) {
            return (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
        }

        function PointInTriangle(pt, v1, v2, v3) {
            var d1, d2, d3;
            var has_neg, has_pos;

            d1 = sign(pt, v1, v2);
            d2 = sign(pt, v2, v3);
            d3 = sign(pt, v3, v1);

            has_neg = (d1 < 0) || (d2 < 0) || (d3 < 0);
            has_pos = (d1 > 0) || (d2 > 0) || (d3 > 0);

            return !(has_neg && has_pos);
        }

        if (OBJobject.mesh) {
            var texCoords = OBJobject.mesh.textureCoordData;
            var indices = OBJobject.mesh.indexData;
            OBJobject.calculateClusters(menuText.fillAngle);


            var pickedClusters = [];

            for (var i in OBJobject.Triangles) {
                var tr = OBJobject.Triangles[i];
                var V0 = { x: texCoords[tr.x * 2 + 0], y: texCoords[tr.x * 2 + 1] };
                var V1 = { x: texCoords[tr.y * 2 + 0], y: texCoords[tr.y * 2 + 1] };
                var V2 = { x: texCoords[tr.z * 2 + 0], y: texCoords[tr.z * 2 + 1] };
                var pick = PointInTriangle({ x: mouseTexU, y: mouseTexV }, V0, V1, V2);
                if (pick) {
                    console.log({ x: mouseTexU, y: mouseTexV }, V0, V1, V2);
                    pickedClusters[tr.cluster] = true;
                    var pick = PointInTriangle({ x: mouseTexU, y: mouseTexV }, V0, V1, V2);
                    //break;
                }

            }

            console.log(pickedClusters);
            for (var clusterNo in pickedClusters) {
                var cluster = OBJobject.Clusters[clusterNo];
                var obj = {
                    BufferTexture: OBJobject.BufferTexture,
                    BufferIndex: gl.createBuffer(),
                    draw: OBJobject.draw,
                }
                obj.BufferIndex.numItems = cluster.length * 3;
                obj.BufferIndex.itemSize = 1;

                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, obj.BufferIndex);
                var indexData = [];
                for (var i in cluster) {
                    indexData.push(OBJobject.mesh.indexData[cluster[i] * 3 + 0]);
                    indexData.push(OBJobject.mesh.indexData[cluster[i] * 3 + 1]);
                    indexData.push(OBJobject.mesh.indexData[cluster[i] * 3 + 2]);
                }
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indexData), gl.STATIC_DRAW);

                OBJobject.RendertoTexture3(gl, obj, OBJobject, shaderFillPaint, WindowWidth, WindowHeight, xx / WindowWidth, (WindowHeight - yy) / WindowHeight, Brush);
                gl.deleteBuffer(obj.BufferIndex);
            }
        } else {

            OBJobject.RendertoTexture3(gl, OBJobject, OBJobject, shaderFillPaint, WindowWidth, WindowHeight, xx / WindowWidth, (WindowHeight - yy) / WindowHeight, Brush);
        }
    }
    else {

        /*
          In this case, we render in different steps:
          1) A circle in the current position of the click, the last position of the click, and a quad between both positons
            is drawn into the stencil buffer of a framebuffer to get the "positions to paint"
          2) Then the geometry is rendered only in the positions that passes the stencil test, so we will only get
            texture coordinates and clipping positions from those texels.
          3) Render the object flattened in texture space, projecting each texel to its corresponding clipping space, and
            checking with the texture of the step (2), if that texel is visible to pain
        */

        //set the framebuffer
        gl.bindFramebuffer(gl.FRAMEBUFFER, m_fboPicking);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);

        gl.clearColor(500, 500, 500, 0);

        // Clear the canvas before we start drawing on it.
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

        if (Brush.prevSize != Brush.size) {
            Brush.loadFromImage(gl);
        }

        /* 
          1)first render of the area to read in the stencil buffer
        */
        gl.enable(gl.STENCIL_TEST);
        gl.depthMask(false);
        gl.colorMask(false, false, false, false);

        gl.stencilFunc(gl.ALWAYS, 1, 0xFF); // Set any stencil to 1
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.stencilMask(0xFF); // Write to stencil buffer





        //>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>stencil draw
        var current = new Vector3D(xx, WindowHeight - yy, 1.0);
        var last = new Vector3D(lastx, WindowHeight - lasty, 1.0);
        var vec = Vector3D.sub(current, last);

        vec.z = 0;

        //calculate orientation of obx    
        var vectorNorm = Vector3D.normalize(vec);
        var unitary = new Vector3D(0.0, 1.0, 0.0);

        var angle = Math.acos(Vector3D.dot(unitary, vectorNorm));
        var axis = Vector3D.cross(unitary, vectorNorm);
        axis = Vector3D.normalize(axis);


        shaderPicking.bind(gl);

        enableAttributes(gl, shaderPicking, ["aVertexPos", "aTexturePosition"]);

        let orthoMatrix = makeOrtho(0.0, WindowWidth, 0.0, WindowHeight, -1000.0, 1000.0);


        gl.uniformMatrix4fv(shaderPicking.getUniformLoc("uPMatrix"), false, new Float32Array(orthoMatrix.flatten()));
        var uViewMatrix = Matrix.I(4);
        gl.uniformMatrix4fv(shaderPicking.getUniformLoc("uViewMatrix"), false, new Float32Array(uViewMatrix.flatten()));


        /* 
          1.1) draw first circle
        */
        var trans2 = Matrix.glTranslate($V([current.x, current.y, 0.0]));
        var scale1 = Matrix.glScale($V([Brush.size / 2, Brush.size / 2, 1.0]));
        let rot1 = Matrix.I(4);
        if (!!normalOverMouse && normalOverMouse[0] !== 500 && normalOverMouse[1] !== 500 && normalOverMouse[2] !== 500) {
            let normal = Vector3D.normalize(new Vector3D(normalOverMouse[0], -normalOverMouse[1], normalOverMouse[2]));
            let xAxis = Vector3D.cross(new Vector3D(0, 1, 0), normal);
            let yAxis = Vector3D.cross(xAxis, normal);
            rot1 = $M([[xAxis.x, xAxis.y, xAxis.z, 0],
            [yAxis.x, yAxis.y, yAxis.z, 0],
            [normal.x, normal.y, normal.z, 0],
            [0, 0, 0, 1]]);
        }
        uModelMatrix = trans2.x(rot1.x(scale1));

        gl.uniformMatrix4fv(shaderPicking.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));

        circle.draw(gl, shaderTextureFS.getAttLoc("aVertexPos"), -1, shaderTextureFS.getAttLoc("aTexturePosition"));

        /* 
          1.2) draw second icrcle
        */

        /*
        var trans3 = Matrix.glTranslate($V([last.x, last.y, 0.0]));
        let rot2 = Matrix.I(4);
        if(!!prevNormalOverMouse && prevNormalOverMouse[0] !== 500 && prevNormalOverMouse[1] !== 500 && normalOverMouse[2] !== 500 ){
          let normal = Vector3D.normalize(new Vector3D(prevNormalOverMouse[0], -prevNormalOverMouse[1], prevNormalOverMouse[2]));
          let xAxis = Vector3D.cross(new Vector3D(0,1,0), normal);
          let yAxis = Vector3D.cross(xAxis, normal);
          rot2 = $M([[xAxis.x, xAxis.y, xAxis.z, 0],
                    [yAxis.x, yAxis.y, yAxis.z, 0],
                    [normal.x, normal.y, normal.z, 0],
                    [0, 0, 0, 1]]);
        }
        uModelMatrix = trans3.x(rot2.x(scale1));
        gl.uniformMatrix4fv(shaderPicking.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));
        circle.draw(gl, shaderTextureFS.getAttLoc("aVertexPos"), -1, shaderTextureFS.getAttLoc("aTexturePosition"));
        */

        /* 
          1.3) draw extended quad
        */

        /*
        var rot = Matrix.glRotate(angle * 180.0 / Math.PI, axis.x, axis.y, axis.z);
        var ft1 = Matrix.glTranslate($V([-0.5, 0.0, 0.0]));
        var ft2 = Matrix.glTranslate($V([last.x, last.y, 0.0]));
        var fs = Matrix.glScale($V([Brush.size, Vector3D.extend(vec), 1.0]));
    
        uModelMatrix = ft2.x(rot.x(fs.x(ft1)));
    
        gl.uniformMatrix4fv(shaderPicking.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));
        
        
        quad.draw(gl, shaderTextureFS.getAttLoc("aVertexPos"), -1, shaderTextureFS.getAttLoc("aTexturePosition"));
        
        */
        disableAttributes(gl, shaderPicking, ["aVertexPos", "aTexturePosition"]);
        //>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>stencil draw


        //activate depth and color again to draw object, only draw what passes the extensil test
        gl.stencilFunc(gl.EQUAL, 1, 0xFF); // Pass test if stencil value is 1
        gl.stencilMask(0x00); // Don't write anything to stencil buffer
        gl.depthMask(true);
        gl.colorMask(true, true, true, true);
        gl.enable(gl.DEPTH_TEST);

        /* 
          1) Normal render of the object with stencil test
        */
        //<Draw object normally>
        shaderPicking.bind(gl);

        gl.activeTexture(gl.TEXTURE0);

        enableAttributes(gl, shaderPicking, ["aVertexPos", "aTexturePosition"]);

        //Set uniforms
        gl.uniformMatrix4fv(shaderPicking.getUniformLoc("uPMatrix"), false, new Float32Array(perspectiveMatrix.flatten()));
        var uViewMatrix = Matrix.I(4);
        gl.uniformMatrix4fv(shaderPicking.getUniformLoc("uViewMatrix"), false, new Float32Array(uViewMatrix.flatten()));

        /*
        if (quaternion == null)
            quaternion = new Quaternion(0.0, 0.0, 0.0, 1.0);
        quaternion.normalize();
        var RotarioMat = quaternion.toMat4();
        //var rot = $M(RotarioMat);
        var trans2 = Matrix.glTranslate($V([translate.x, translate.y, -3.0 + translate.z]));
        var scaleMat = Matrix.glScale($V([scale, scale, scale]));
        uModelMatrix = trans2.x(RotarioMat.x(scaleMat));
        */
        updateModelView();

        gl.uniformMatrix4fv(shaderPicking.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));

        OBJobject.draw(gl, shaderPicking.getAttLoc("aVertexPos"), -1, shaderPicking.getAttLoc("aTexturePosition"));

        disableAttributes(gl, shaderPicking, ["aVertexPos", "aTexturePosition"]);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);


        gl.stencilMask(0xFF); // Write to stencil buffer
        gl.disable(gl.STENCIL_TEST);



        /* 
          3) Render of flattened object to paint texture
        */
        var ProjMat = perspectiveMatrix.x(uViewMatrix.x(uModelMatrix));
        OBJobject.RendertoTexture(gl, quad, shaderPaint, WindowWidth, WindowHeight, Brush, m_projTexture, ProjMat);
    }
}


function resizeCanvas2() {
  resizeCanvas(canvas);
}


function resizeCanvas(canvas) {



  // Lookup the size the browser is displaying the canvas.
  WindowWidth = Math.floor(canvas.clientWidth * window.devicePixelRatio);
  WindowHeight = Math.floor(canvas.clientHeight * window.devicePixelRatio);

  let update = false;

  // Check if the canvas is not the same size.
  if (canvas.width !== WindowWidth ||
      canvas.height !== WindowHeight) {

    // Make the canvas the same size
    canvas.width = WindowWidth;
    canvas.height = WindowHeight;
    
    //Make the perspective Matrix
    perspectiveMatrix = makePerspective(45.0, WindowWidth/WindowHeight, ncp, fcp);
    gl.viewport(0,0,WindowWidth,WindowHeight);

    initPickingBuffers();
  }
}


//
// start
//
// Called when the canvas is created to get the ball rolling.
// Figuratively, that is. There's nothing moving in this demo.
//
function start() {
	
  canvas = document.getElementById("glcanvas");
  canvas.addEventListener("webglcontextlost", function(event) {
            event.preventDefault();
          }, false);


      
  WindowWidth = canvas.width;
  WindowHeight = canvas.height;
  

  initWebGL(canvas);      // Initialize the GL context
  // Only continue if WebGL is available and working
  
  if (gl) {
  
    console.log(gl.getExtension('OES_element_index_uint'));
    console.log(gl.getExtension("EXT_color_buffer_float"));
    console.log(gl.getExtension('WEBGL_draw_buffers'));
    console.log(gl.getExtension("OES_texture_float"));

    window.addEventListener('resize', resizeCanvas2);
    resizeCanvas2();

    gl.clearColor(0.0, 0.0, 0.0, 1.0);  // Clear to black, fully opaque
    gl.clearDepth(1.0);                 // Clear everything
    gl.enable(gl.DEPTH_TEST);           // Enable depth testing
    gl.depthFunc(gl.LEQUAL);            // Near things obscure far things
    
    // Initialize the shaders; this is where all the lighting for the
    // vertices and so forth is established.
    initShaders();
     

    //Init geometry
  	quad = new Quad(gl);
      circle = new Circle(gl);
      uvquad = new UVQuad(gl,1,1);
      Snaptex = gl.createTexture();

  	OBJobject = new OBJ(gl);
    Brush = new brushTexture(gl);
     
  	OBJobject.initSpehere(gl, 20, 20, 0.5, [1.0, 1.0, 1.0, 1.0]);
    OBJobject.loadTexture(gl);
      var sn = document.getElementById(`snapimg`);
      var canvas2 = document.createElement("canvas");
      context2 = canvas2.getContext('2d');
      //context2.drawImage(sn, 100, 100);
      canvas2.width = 100;
      canvas2.height = 100;
      var centerX = canvas2.width / 2;
      var centerY = canvas2.height / 2;
      var radius = 48;

      context2.beginPath();
      context2.arc(centerX, centerY, radius, 0, 2 * Math.PI, false);
      context2.fillStyle = 'yellow';
      context2.fill();
      context2.lineWidth = 5;
      context2.strokeStyle = '#003300';
      context2.stroke();
    //Pass the texture to OpenGL
    imageTexture.addEventListener("load", 
                      //Handle new image on load
                      function(){
                        OBJobject.loadFromImage(gl, imageTexture);
                      }, false);

    //imageBlur =  document.getElementById("brushImage");
      imageTextureBrush.style.transform = "rotate(270deg)";
      imageTextureBrush.addEventListener("load",
          //Handle new image on load
          function () {
              OBJobject.loadFromImageBrush(gl, imageTextureBrush);
          }, false); 
      Snap.addEventListener("load",
          //Handle new image on load
          function () {
              gl.bindTexture(gl.TEXTURE_2D, Snaptex);
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, Snap);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);


              gl.bindTexture(gl.TEXTURE_2D, null);
          }, false);
      
    var color = new Vector3D(1.0,0.0,1.0);
      Brush.loadFromImage(gl);
   
  
      //imageTextureBrush.srcset = 'images/shoe.png';
      //Snap.src =  'images/Snap.png';
      Snap.src = canvas2.toDataURL();// "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAACWCAYAAABkW7XSAAAEYklEQVR4Xu3UAQkAAAwCwdm/9HI83BLIOdw5AgQIRAQWySkmAQIEzmB5AgIEMgIGK1OVoAQIGCw/QIBARsBgZaoSlAABg+UHCBDICBisTFWCEiBgsPwAAQIZAYOVqUpQAgQMlh8gQCAjYLAyVQlKgIDB8gMECGQEDFamKkEJEDBYfoAAgYyAwcpUJSgBAgbLDxAgkBEwWJmqBCVAwGD5AQIEMgIGK1OVoAQIGCw/QIBARsBgZaoSlAABg+UHCBDICBisTFWCEiBgsPwAAQIZAYOVqUpQAgQMlh8gQCAjYLAyVQlKgIDB8gMECGQEDFamKkEJEDBYfoAAgYyAwcpUJSgBAgbLDxAgkBEwWJmqBCVAwGD5AQIEMgIGK1OVoAQIGCw/QIBARsBgZaoSlAABg+UHCBDICBisTFWCEiBgsPwAAQIZAYOVqUpQAgQMlh8gQCAjYLAyVQlKgIDB8gMECGQEDFamKkEJEDBYfoAAgYyAwcpUJSgBAgbLDxAgkBEwWJmqBCVAwGD5AQIEMgIGK1OVoAQIGCw/QIBARsBgZaoSlAABg+UHCBDICBisTFWCEiBgsPwAAQIZAYOVqUpQAgQMlh8gQCAjYLAyVQlKgIDB8gMECGQEDFamKkEJEDBYfoAAgYyAwcpUJSgBAgbLDxAgkBEwWJmqBCVAwGD5AQIEMgIGK1OVoAQIGCw/QIBARsBgZaoSlAABg+UHCBDICBisTFWCEiBgsPwAAQIZAYOVqUpQAgQMlh8gQCAjYLAyVQlKgIDB8gMECGQEDFamKkEJEDBYfoAAgYyAwcpUJSgBAgbLDxAgkBEwWJmqBCVAwGD5AQIEMgIGK1OVoAQIGCw/QIBARsBgZaoSlAABg+UHCBDICBisTFWCEiBgsPwAAQIZAYOVqUpQAgQMlh8gQCAjYLAyVQlKgIDB8gMECGQEDFamKkEJEDBYfoAAgYyAwcpUJSgBAgbLDxAgkBEwWJmqBCVAwGD5AQIEMgIGK1OVoAQIGCw/QIBARsBgZaoSlAABg+UHCBDICBisTFWCEiBgsPwAAQIZAYOVqUpQAgQMlh8gQCAjYLAyVQlKgIDB8gMECGQEDFamKkEJEDBYfoAAgYyAwcpUJSgBAgbLDxAgkBEwWJmqBCVAwGD5AQIEMgIGK1OVoAQIGCw/QIBARsBgZaoSlAABg+UHCBDICBisTFWCEiBgsPwAAQIZAYOVqUpQAgQMlh8gQCAjYLAyVQlKgIDB8gMECGQEDFamKkEJEDBYfoAAgYyAwcpUJSgBAgbLDxAgkBEwWJmqBCVAwGD5AQIEMgIGK1OVoAQIGCw/QIBARsBgZaoSlAABg+UHCBDICBisTFWCEiBgsPwAAQIZAYOVqUpQAgQMlh8gQCAjYLAyVQlKgIDB8gMECGQEDFamKkEJEDBYfoAAgYyAwcpUJSgBAgbLDxAgkBEwWJmqBCVAwGD5AQIEMgIGK1OVoAQIGCw/QIBARsBgZaoSlACBB1YxAJfjJb2jAAAAAElFTkSuQmCC";
      BindRotatedImg('images/shoe.png');
     // imageTextureBrush.src = 'images/shoe.png';
    // Add event listener for `click` events.
    //On Click
    canvas.addEventListener('mousedown', mousedown, false);
    //On Release
    canvas.addEventListener('mouseup', mouseup, false);
    //On leave
    canvas.addEventListener('mouseleave', mouseleave, false);
    //On move
    canvas.addEventListener('mousemove', mousemove, false);

	// IE9, Chrome, Safari, Opera
	canvas.addEventListener("mousewheel", onMouseWheel, false);
	// Firefox
	canvas.addEventListener("DOMMouseScroll", onMouseWheel, false);			

	
	
    //On key pressed
    window.addEventListener('keydown', keydown, false);
    //On key up
    window.addEventListener('keyup', keyup, false);


    createMenu();


	
    loadingSpinner(false);
    // Set up to draw the scene periodically.
    requestAnimFrame(drawScene);
  }else{
    console.log("Your browser doesn't support WebGL");
  }
}

//
// initWebGL
//
// Initialize WebGL, returning the GL context or null if
// WebGL isn't available or could not be initialized.
//
function initWebGL() {
  try {
    gl = canvas.getContext("webgl2",);
    
    if(!gl){
      gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");   
    }
  }
  catch(e) {
  }
  
  // If we don't have a GL context, give up now
  
  if (!gl) {
    alert("Unable to initialize WebGL. Your browser may not support it.");
  }
}

function loadingSpinner(show, text){
	 if(text){
		 document.getElementById("loader-info").innerText = text;
	 }
	 document.getElementById("loader").style.display = (show?"block":"none");
}

//
// drawScene
//
// Draw the scene.
//
function drawScene() {
  
  if(OBJobject.needInit){
	  loadingSpinner(true, "Init Model: Prepare geometry");
	  OBJobject.needInit = false;
	  setTimeout(function(){
		OBJobject.initModel();
	  },0);
  }
  if(OBJobject.blockRender){
	  requestAnimFrame(drawScene);
	  return;
  }
  if(menuText.TexturedView){
  	gl.clearColor(0.0,0.0,0.0,0.0);
  	// Clear the canvas before we start drawing on it.
  	gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    

    //<Draw full screen quad with texture>
    shaderTextureFS.bind(gl);
    
    gl.activeTexture(gl.TEXTURE0);
    OBJobject.bindTexture();
    
    //gl.bindTexture(gl.TEXTURE_2D, OBJobject.textureFlatten);
    //gl.bindTexture(gl.TEXTURE_2D, m_UVTexture);
    
    enableAttributes(gl, shaderTextureFS, ["aVertexPos", "aTexturePosition"]);

    gl.uniformMatrix4fv(shaderTextureFS.getUniformLoc("uPMatrix"), false, new Float32Array(orthoMatrix.flatten()));
    var uModel = Matrix.I(4);
    gl.uniformMatrix4fv(shaderTextureFS.getUniformLoc("uModel"), false, new Float32Array(uModel.flatten()));
    gl.uniform1i(shaderTextureFS.getUniformLoc("tex"), 0);

    quad.draw(gl, shaderTextureFS.getAttLoc("aVertexPos"), -1, shaderTextureFS.getAttLoc("aTexturePosition"));

    disableAttributes(gl, shaderTextureFS, ["aVertexPos", "aTexturePosition"]);

    if(menuText.flattenObject){
      //<Draw object in texture space>
      shTexture.bind(gl);

      enableAttributes(gl, shTexture, ["aTexturePosition"]);

      gl.uniformMatrix4fv(shTexture.getUniformLoc("uPMatrix"), false, new Float32Array(orthoMatrix.flatten()));

      OBJobject.drawWireframe(gl, -1, -1, shTexture.getAttLoc("aTexturePosition"));

      disableAttributes(gl, shTexture, ["aTexturePosition"]);
    }
    
		
  } else {
      gl.enable(gl.DEPTH_TEST);
      //gl.disable(gl.DEPTH_TEST);
  	gl.clearColor(0.15,0.15,0.15,1.0);
  	// Clear the canvas before we start drawing on it.
  	gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    if (Brush.prevSize != Brush.size)
    {
    Brush.loadFromImage(gl);
    }

    //<Draw object normally>
    shaderNormal.bind(gl);

    //gl.activeTexture(gl.TEXTURE0);

    enableAttributes(gl, shaderNormal, ["aVertexPos", "aNormalPosition", "aTexturePosition"]);

    //Set uniforms
    gl.uniformMatrix4fv(shaderNormal.getUniformLoc("uPMatrix"), false, new Float32Array(perspectiveMatrix.flatten()));
    var uViewMatrix = Matrix.I(4);
    gl.uniformMatrix4fv(shaderNormal.getUniformLoc("uViewMatrix"), false, new Float32Array(uViewMatrix.flatten()));

	/*
	if (quaternion == null)
		quaternion = new Quaternion(0.0, 0.0, 0.0, 1.0);
    quaternion.normalize();
    var RotarioMat = quaternion.toMat4();
    //var rot = $M(RotarioMat);
    var trans2 = Matrix.glTranslate($V([translate.x, translate.y, -3.0 + translate.z]));
    var scaleMat = Matrix.glScale($V([scale, scale, scale]));
    uModelMatrix = trans2.x(RotarioMat.x(scaleMat));
	*/
	updateModelView();
      gl.uniformMatrix4fv(shaderNormal.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));
      
      var resultm = decalMat(vec3.fromValues(Texturetranslate.x + (0.5 / stampscale), Texturetranslate.y + (0.5 / stampscale), -3.0),stampRotation,stampscale);
      //mat4.multiply(resultm, resultm, perp);
      gl.uniformMatrix4fv(shaderNormal.getUniformLoc("u_textureMatrix"), false, resultm);

    gl.uniform1i(shaderNormal.getUniformLoc("light"), menuText.light);
    gl.uniform1i(shaderNormal.getUniformLoc("textureEnable"), menuText.texture);
    gl.uniform1i(shaderNormal.getUniformLoc("tex"), 0);
      gl.uniform1i(shaderNormal.getUniformLoc("u_projectedTexture"), 1);
      gl.uniform1i(shaderNormal.getUniformLoc("snapTexture"), 2);
      gl.uniform1i(shaderNormal.getUniformLoc("PlaneDraw"), 0); 
     /* if (stickers.length>1)*/ {
          if (menuText.ImageBrush) {
       
         
              //gl.blendFuncSeparate(gl.SRC_ALPHA,  //sourcRGB will be multiplied by SRC_ALPHA
              //    gl.ONE_MINUS_SRC_ALPHA,             //destinationRGB will be multiplied by ONE_MINUS_SRC_ALPHA 
              //    gl.SRC_ALPHA,                       //sourceALPHA will be multiplied by SRC_ALPHA
              //    gl.DST_ALPHA);
              gl.uniform1i(shaderNormal.getUniformLoc("TextureProjection"), 1);
          }

          var st = new Sticker();
          st.Perspective = resultm;
          st.ModelMat = new Float32Array(uModelMatrix.flatten());
          if (!menuText.ImageBrush) {
              st.Perspective = mat4.create();
              st.ModelMat = mat4.create();
          }
          if (!stickers)
              stickers.push(st);
          else
              stickers[0] = st;
          gl.uniform1i(shaderNormal.getUniformLoc("numstickers"), stickers.length);
          for (var i = 0; i < stickers.length; i++) {
              gl.uniformMatrix4fv(shaderNormal.getUniformLoc("_stickers[" + i +"].Perspective"), false, stickers[i].Perspective);
              gl.uniformMatrix4fv(shaderNormal.getUniformLoc("_stickers[" + i + "].Model"), false, stickers[i].ModelMat);
          }
      }

      if (!menuText.ImageBrush)
          gl.uniform1i(shaderNormal.getUniformLoc("numstickers"), 0);
      //    gl.uniform1i(shaderNormal.getUniformLoc("TextureProjection"), 0);
    gl.activeTexture(gl.TEXTURE0);
      OBJobject.bindTexture();
      gl.activeTexture(gl.TEXTURE1);
      OBJobject.bindBrush();
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, Snaptex);

     //Draw the object wireframe or not


     
	gl.enable(gl.POLYGON_OFFSET_FILL);
	gl.polygonOffset(1, 1);
    if(!menuText.wireframe){
    	OBJobject.draw(gl, shaderNormal.getAttLoc("aVertexPos"), shaderNormal.getAttLoc("aNormalPosition"), shaderNormal.getAttLoc("aTexturePosition"));
    }else{
    	OBJobject.drawWireframe(gl, shaderNormal.getAttLoc("aVertexPos"), shaderNormal.getAttLoc("aNormalPosition"), shaderNormal.getAttLoc("aTexturePosition"));
    }
      if (menuText.ImageBrush) {
          translate.z =-1.0;
          gl.disable(gl.DEPTH_TEST);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          var trans21 = Matrix.glTranslate($V([-2.0, -2.0, -3.0]));
          var scaleMat1 = Matrix.glScale($V([4.0, 4.0, 2.0]));
          var uModelMatrixplane = trans21.x(scaleMat1);
          gl.uniformMatrix4fv(shaderNormal.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrixplane.flatten()));
          gl.uniformMatrix4fv(shaderNormal.getUniformLoc("_stickers[0].Model"), false, new Float32Array(uModelMatrixplane.flatten()));
    
          
          gl.uniform1i(shaderNormal.getUniformLoc("PlaneDraw"), 1);
         uvquad.draw(gl, shaderNormal.getAttLoc("aVertexPos"), shaderNormal.getAttLoc("aNormalPosition"), shaderNormal.getAttLoc("aTexturePosition"));
          if (stickers.length == 1) {
              var stsnap = new Sticker();
              stsnap.Perspective = decalMat(vec3.fromValues(Texturetranslate.x - (0.5 / stampscale), Texturetranslate.y - (0.5 / stampscale), -3.0), stampRotation, 15);
              stsnap.ModelMat = new Float32Array(uModelMatrixplane.flatten());
              stickers.push(stsnap);

              stsnap = new Sticker();
              stsnap.Perspective = decalMat(vec3.fromValues(Texturetranslate.x - (0.5 / stampscale), Texturetranslate.y + ((0.5 / stampscale) + 1 / 15), -3.0), stampRotation, 15);
              stsnap.ModelMat = new Float32Array(uModelMatrixplane.flatten());
              stickers.push(stsnap);

              stsnap = new Sticker();
              stsnap.Perspective = decalMat(vec3.fromValues(Texturetranslate.x + ((0.5 / stampscale) + 1 / 15), Texturetranslate.y - (0.5 / stampscale), -3.0), stampRotation, 15);
              stsnap.ModelMat = new Float32Array(uModelMatrixplane.flatten());
              stickers.push(stsnap);

              stsnap = new Sticker();
              stsnap.Perspective = decalMat(vec3.fromValues(Texturetranslate.x + ((0.5 / stampscale) + 1 / 15), Texturetranslate.y + ((0.5 / stampscale) + 1 / 15), -3.0), stampRotation, 15);
              stsnap.ModelMat = new Float32Array(uModelMatrixplane.flatten());
              stickers.push(stsnap);

              stsnap = new Sticker();
              stsnap.Perspective = decalMat(vec3.fromValues(Texturetranslate.x + ((0.025 / stampscale)), Texturetranslate.y - ((0.5 / stampscale) + 1 / 15), -3.0), stampRotation, 15);
              stsnap.ModelMat = new Float32Array(uModelMatrixplane.flatten());
              stickers.push(stsnap);
          }
          else {
              stickers[1].Perspective = decalMat(vec3.fromValues(Texturetranslate.x - (0.5 / stampscale), Texturetranslate.y - (0.5 / stampscale), -3.0), stampRotation, 15);
              stickers[2].Perspective = decalMat(vec3.fromValues(Texturetranslate.x - (0.5 / stampscale), Texturetranslate.y + ((0.5 / stampscale) + 1 / 15), -3.0), stampRotation, 15);
              stickers[3].Perspective = decalMat(vec3.fromValues(Texturetranslate.x + ((0.5 / stampscale) + 1 / 15), Texturetranslate.y - (0.5 / stampscale), -3.0), stampRotation, 15);
              stickers[4].Perspective = decalMat(vec3.fromValues(Texturetranslate.x + ((0.5 / stampscale) + 1 / 15), Texturetranslate.y + ((0.5 / stampscale) + 1 / 15), -3.0), stampRotation, 15);
              stickers[5].Perspective = decalMat(vec3.fromValues(Texturetranslate.x + ((0.025 / stampscale)), Texturetranslate.y - ((0.625 / stampscale) + 1 / 15), -3.0), stampRotation, 15);
          }

         
          gl.disable(gl.BLEND);
      }
      if (menuText.texturemergedraw) {
          menuText.texturemergedraw = false;
          gl.enable(gl.BLEND);
          var oldwidth = WindowWidth;
          var oldheight = WindowHeight;
          WindowWidth = OBJobject.textureSize[0];
          WindowHeight = OBJobject.textureSize[1];
          gl.viewport(0, 0, WindowWidth, WindowHeight);
          ImgBrushShader.bind(gl);
          const texFbPair2 = createByteTextureAndFramebuffer(gl, WindowWidth, WindowHeight);
          ImgBrushShader.bind(gl);
          gl.bindFramebuffer(gl.FRAMEBUFFER, texFbPair2.fb);
          gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
          //gl.activeTexture(gl.TEXTURE0);

          enableAttributes(gl, ImgBrushShader, ["aVertexPos", "aNormalPosition", "aTexturePosition"]);

          //Set uniforms

          gl.uniformMatrix4fv(ImgBrushShader.getUniformLoc("uPMatrix"), false, new Float32Array(orthoMatrix.flatten()));
          gl.uniformMatrix4fv(ImgBrushShader.getUniformLoc("uViewMatrix"), false, new Float32Array(uViewMatrix.flatten()));

          updateModelView();
          gl.uniformMatrix4fv(ImgBrushShader.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));

          gl.uniformMatrix4fv(ImgBrushShader.getUniformLoc("u_textureMatrix"), false, resultm);

          gl.uniform1i(ImgBrushShader.getUniformLoc("light"), menuText.light);
          gl.uniform1i(ImgBrushShader.getUniformLoc("textureEnable"), menuText.texture);
          gl.uniform1i(ImgBrushShader.getUniformLoc("tex"), 0);
          gl.uniform1i(ImgBrushShader.getUniformLoc("u_projectedTexture"), 1);
          gl.uniform1i(ImgBrushShader.getUniformLoc("snapTexture"), 2);
          gl.uniform1i(ImgBrushShader.getUniformLoc("PlaneDraw"), 0);
          {
              //gl.enable(gl.BLEND);
             // gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
              gl.uniform1i(ImgBrushShader.getUniformLoc("TextureProjection"), 1);

              gl.uniform1i(ImgBrushShader.getUniformLoc("numstickers"), stickers.length);
              for (var i = 0; i < stickers.length; i++) {
                  gl.uniformMatrix4fv(ImgBrushShader.getUniformLoc("_stickers[" + i + "].Perspective"), false, stickers[i].Perspective);
                  gl.uniformMatrix4fv(ImgBrushShader.getUniformLoc("_stickers[" + i + "].Model"), false, stickers[i].ModelMat);
              }
          }
          gl.activeTexture(gl.TEXTURE0);
          OBJobject.bindTexture();
          gl.activeTexture(gl.TEXTURE1);
          OBJobject.bindBrush();
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, Snaptex);
          //quad.draw(gl, shaderTextureFS.getAttLoc("aVertexPos"), -1, shaderTextureFS.getAttLoc("aTexturePosition"));
          uvquad.draw(gl, shaderNormal.getAttLoc("aVertexPos"), shaderNormal.getAttLoc("aNormalPosition"), shaderNormal.getAttLoc("aTexturePosition"));
          OBJobject.draw(gl, shaderNormal.getAttLoc("aVertexPos"), shaderNormal.getAttLoc("aNormalPosition"), shaderNormal.getAttLoc("aTexturePosition"));
          //var imm = OBJobject.createImageFromTexture(gl, texFbPair2.tex, WindowWidth, WindowHeight);
         // OBJobject.loadFromImage(gl, imm);
          OBJobject.texture = texFbPair2.tex;
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
           WindowWidth = oldwidth;
          WindowHeight = oldheight;
          gl.viewport(0, 0, WindowWidth, WindowHeight);
      }
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
	gl.disable(gl.POLYGON_OFFSET_FILL);
    disableAttributes(gl, shaderNormal, ["aVertexPos", "aNormalPosition", "aTexturePosition"]);


      //Shader for normals and points
      shaderFlatColor.bind(gl);

      enableAttributes(gl, shaderFlatColor, ["aVertexPos"]);

      gl.uniformMatrix4fv(shaderFlatColor.getUniformLoc("uPMatrix"), false, new Float32Array(perspectiveMatrix.flatten()));
      gl.uniformMatrix4fv(shaderFlatColor.getUniformLoc("uViewMatrix"), false, new Float32Array(uViewMatrix.flatten()));
      gl.uniformMatrix4fv(shaderFlatColor.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));

      if (menuText.vertex) {
          gl.uniform3f(shaderFlatColor.getUniformLoc("color"), 1.0, 0.0, 0.0);
          OBJobject.drawVertex(gl, shaderFlatColor.getAttLoc("aVertexPos"));
      }

      if (menuText.normal) {
          gl.uniform3f(shaderFlatColor.getUniformLoc("color"), 0.0, 0.0, 1.0);
          OBJobject.drawNormal(gl, shaderFlatColor.getAttLoc("aVertexPos"));
      }
      if (menuText.fillMode && menuText.fillShowEdges) {
          gl.uniform3f(shaderFlatColor.getUniformLoc("color"), 1.0, 1.0, 0.0);
          OBJobject.drawEdges(gl, shaderNormal.getAttLoc("aVertexPos"), shaderNormal.getAttLoc("aNormalPosition"), shaderNormal.getAttLoc("aTexturePosition"));
      }


      /** Draw circle brush */
      if (!menuText.ImageBrush &&!!normalOverMouse && normalOverMouse[0] !== 500 && normalOverMouse[1] !== 500 && normalOverMouse[2] !== 500 && shiftKey == false && menuText.fillMode == false) {
          gl.disable(gl.DEPTH_TEST);

          var trans2 = Matrix.glTranslate($V([lastx, WindowHeight - lasty, 0.0]));
          var scale1 = Matrix.glScale($V([Brush.size / 2, Brush.size / 2, 1.0]));
          var normal = Vector3D.normalize(new Vector3D(normalOverMouse[0], -normalOverMouse[1], normalOverMouse[2]));
          var xAxis = Vector3D.cross(new Vector3D(0, 1, 0), normal);
          var yAxis = Vector3D.cross(xAxis, normal);
          var rot = $M([[xAxis.x, xAxis.y, xAxis.z, 0],
          [yAxis.x, yAxis.y, yAxis.z, 0],
          [normal.x, normal.y, normal.z, 0],
          [0, 0, 0, 1]]);
          uModelMatrix = trans2.x(rot.x(scale1));

          let orthoMatrix = makeOrtho(0.0, WindowWidth, 0.0, WindowHeight, -1000.0, 1000.0);

          gl.uniform3f(shaderFlatColor.getUniformLoc("color"), 0.0, 1.0, 0.5);

          gl.uniformMatrix4fv(shaderFlatColor.getUniformLoc("uPMatrix"), false, new Float32Array(orthoMatrix.flatten()));
          gl.uniformMatrix4fv(shaderFlatColor.getUniformLoc("uViewMatrix"), false, new Float32Array(Matrix.I(4).flatten()));
          gl.uniformMatrix4fv(shaderFlatColor.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));


          circle.drawWired(gl, shaderFlatColor.getAttLoc("aVertexPos"));
          gl.enable(gl.DEPTH_TEST);
      }
    /** Finish circle brush */


      //OBJobject.createImageFromTexture(gl, texFbPair2.tex, 1000, 1000);
    /** Finish circle brush */
 
    disableAttributes(gl, shaderFlatColor, ["aVertexPos"]);
  }

   requestAnimFrame(drawScene);
}
function decalMat(translate, Rotation, scale) {
    var perp = mat4.create();
    mat4.perspective(perp, 200.0, 1.0, -3.0, -2.90);
    //mat4.frustum(perp, 0.0, 1.0, 0.0, 1.0, -1.0, 0.0);
    var vmat = mat4.create();
    mat4.lookAt(vmat, vec3.fromValues(0.0, 0.0, 1.0), vec3.fromValues(0.0, 0.0, 0.0), vec3.fromValues(0.0, 1.0, 0.0));
    var mult = mat4.create();
    var trans = mat4.create();
    var trans2 = mat4.create();
    var translated = mat4.create();
    var scalemat = mat4.create();
    var model = mat4.create();
    var resultm = mat4.create();
    var rotateXMatrix = mat4.create();
    var rotateYMatrix = mat4.create();

    mat4.fromZRotation(rotateXMatrix, DegreetoRadians(Rotation));
    mat4.fromYRotation(rotateYMatrix, 0.0);
    mat4.multiply(mult, rotateXMatrix, rotateYMatrix);

    mat4.fromTranslation(trans, translate);
    mat4.fromScaling(scalemat, vec3.fromValues(scale, scale, scale));

    mat4.multiply(translated, trans, mult);
    mat4.multiply(model, scalemat, translated);
    mat4.multiply(resultm, model, vmat);
    return resultm;
}
function createTextureAndFramebuffer(gl, width, height) {

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    // gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(
        gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tex, 0);
    return { tex: tex, fb: fb };
}
function createByteTextureAndFramebuffer(gl, width, height) {

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    // gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(
        gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tex, 0);
    return { tex: tex, fb: fb };
}
function drawPickingPass(x, y)
{
    if (menuText.ImageBrush) {


        return;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, m_fboPicking);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

    gl.clearColor(500, 500, 500, 0);

    // Clear the canvas before we start drawing on it.
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    /* 
      1) Normal render of the object with stencil test
    */
    //<Draw object normally>
    shaderPicking.bind(gl);

    enableAttributes(gl, shaderPicking, ["aVertexPos", "aNormalPosition", "aTexturePosition"]);

    //Set uniforms
    gl.uniformMatrix4fv(shaderPicking.getUniformLoc("uPMatrix"), false, new Float32Array(perspectiveMatrix.flatten()));
    var uViewMatrix = Matrix.I(4);
    gl.uniformMatrix4fv(shaderPicking.getUniformLoc("uViewMatrix"), false, new Float32Array(uViewMatrix.flatten()));

    /*
      if (quaternion == null)
          quaternion = new Quaternion(0.0, 0.0, 0.0, 1.0);
    quaternion.normalize();
    var RotarioMat = quaternion.toMat4();
    //var rot = $M(RotarioMat);
    var trans2 = Matrix.glTranslate($V([translate.x, translate.y, -3.0 + translate.z]));
    var scaleMat = Matrix.glScale($V([scale, scale, scale]));
    uModelMatrix = trans2.x(RotarioMat.x(scaleMat));
    */
    updateModelView();

    gl.uniformMatrix4fv(shaderPicking.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));

    OBJobject.draw(gl, shaderPicking.getAttLoc("aVertexPos"), shaderPicking.getAttLoc("aNormalPosition"), shaderPicking.getAttLoc("aTexturePosition"));

    disableAttributes(gl, shaderPicking, ["aVertexPos", "aNormalPosition", "aTexturePosition"]);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    //extract information from frame buffer
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, m_fboPicking);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);

    var val = new Float32Array(1 * 1 * 4);
    gl.readPixels(x, (WindowHeight - y), 1, 1, gl.RGBA, gl.FLOAT, val);

    prevNormalOverMouse = normalOverMouse;
    normalOverMouse = val;

    gl.readBuffer(gl.COLOR_ATTACHMENT1);
    var val = new Float32Array(1 * 1 * 4);
    gl.readPixels(x, (WindowHeight - y), 1, 1, gl.RGBA, gl.FLOAT, val);
    mouseTexU = val[0];
    mouseTexV = val[1];


    gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
}

//
// initShaders
//
// Initialize the shaders, so WebGL knows how to light our scene.
//
function initShaders() {
  
  // Create the shader program
  shTexture = new Shader("Object to texture space", textureSpaceObjectRender_vs, textureSpaceObjectRender_fs);
  shTexture.compileShader(gl);
  shTexture.bind(gl);


  // Create normal rendering shader program
  shaderNormal = new Shader("Normal Rendering", shader_vs, shader_fs);
  shaderNormal.compileShader(gl);
  shaderNormal.bind(gl);


  // Picking shader
  shaderPicking = new Shader("Picking Shader Rendering", pickingShader_vs, pickingShader_fs);
  shaderPicking.compileShader(gl);
  shaderPicking.bind(gl);

  //Create Texture Full screen shader
  shaderTextureFS = new Shader("Normal Rendering", textureRender_vs, textureRender_fs);
  shaderTextureFS.compileShader(gl);
    shaderTextureFS.bind(gl);



    //Create Texture Full screen shader
    ImgBrushShader = new Shader("Normal Rendering", ImageBrush_vs, ImageBrush_fs);
    ImgBrushShader.compileShader(gl);
    ImgBrushShader.bind(gl);
    
  //Create Texture for Color flat rendering
  shaderFlatColor = new Shader("Flat color Rendering", flatcolor_vs, flatcolor_fs);
  shaderFlatColor.compileShader(gl);
  shaderFlatColor.bind(gl);

  //Create Texture for Color flat rendering
  shaderPaint = new Shader("Paint Rendering", paint_vs, paint_fs);
  shaderPaint.compileShader(gl);
  shaderPaint.bind(gl);


  //Create Texture for Color flat rendering
  shaderPaint2 = new Shader("Paint Rendering 2", paint_vs2, paint_fs2);
  shaderPaint2.compileShader(gl);
  shaderPaint2.bind(gl);
  
  //Create Shader for flat triangles rendering to texture by texture coordinates 
  shaderFillPaint = new Shader("Paint Fill Rendering ", paint_fill_vs2, paint_fill_fs2);
  shaderFillPaint.compileShader(gl);
  shaderFillPaint.bind(gl);
}


function initPickingBuffers() {


    // Create the FBO
    if (m_projTexture !== null) {

        gl.deleteTexture(m_projTexture);
        gl.deleteTexture(m_UVTexture);
        gl.deleteTexture(m_NormalCoordinates);
    }

    if (m_fboPicking === null) {
        m_renderbuffer = gl.createRenderbuffer();
        m_fboPicking = gl.createFramebuffer();
    }

    m_projTexture = gl.createTexture();
    m_UVTexture = gl.createTexture();
    m_NormalCoordinates = gl.createTexture();


    gl.bindFramebuffer(gl.FRAMEBUFFER, m_fboPicking);

    //texture for projected coordinates
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, m_projTexture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, WindowWidth, WindowHeight, 0, gl.RGBA, gl.FLOAT, null);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 0);



    //texture for texture coordinates
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, m_UVTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, WindowWidth, WindowHeight, 0, gl.RGBA, gl.FLOAT, null);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 0);


    //texture for texture coordinates
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, m_NormalCoordinates);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, WindowWidth, WindowHeight, 0, gl.RGBA, gl.FLOAT, null);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 0);


    gl.bindRenderbuffer(gl.RENDERBUFFER, m_renderbuffer);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_STENCIL, WindowWidth, WindowHeight);

    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, m_projTexture, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, m_UVTexture, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT2, gl.TEXTURE_2D, m_NormalCoordinates, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, m_renderbuffer);

    gl.bindRenderbuffer(gl.RENDERBUFFER, null);


    // Disable reading to avoid problems with older GPUs
    gl.readBuffer(gl.NONE);

    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);

    // Verify that the FBO is correct
    var Status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);

    if (Status !== gl.FRAMEBUFFER_COMPLETE) {
        console.log("Problem with framebuffer " + Status + ". Should be " + gl.FRAMEBUFFER_COMPLETE);
    }

    // Restore the default framebuffer
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
RadianstoDegrees = function (angle) {
    return angle * (180 / Math.PI);
}

DegreetoRadians = function (angle) {
    return angle * (Math.PI / 180);
}

