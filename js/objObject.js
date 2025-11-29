//Copyright© SimplyColor3D 2018 
OBJ = function(gl){
	this.Data;
	this.Buffer;
	this.BufferIndex;
	this.BufferIndexLines;
	this.BufferIndexEdgesLines;
	this.BufferIndexVertex;
	this.BufferIndexVertexNormal;
	this.BufferLineNormal;
	this.BufferNormal;
	this.BufferTexture;
	this.sbo;
	this.texture;
	this.textureFlatten;
	this.texsize = 4096;
	this.textureSize=[0, 0];
	this.hasTextCoords=true;

	this.Triangles = [];
	this.Vertex = [];
	this.Textures = [];
	this.Normals = [];

	//Generate the sphere buffer for planet and moon
	this.Buffer = gl.createBuffer();
	this.BufferNormal = gl.createBuffer();
	this.BufferTexture = gl.createBuffer();
	this.BufferIndex = gl.createBuffer();
	this.BufferIndexLines = gl.createBuffer();
	this.BufferIndexEdgesLines = gl.createBuffer();
	this.BufferIndexVertex = gl.createBuffer();
	this.BufferIndexVertexNormal = gl.createBuffer();
	this.BufferLineNormal = gl.createBuffer();

	//Create framebuffer
	this.frameBuffer = gl.createFramebuffer();
	this.sbo = gl.createRenderbuffer();

	//create textures
	this.texture = gl.createTexture();
	this.textureFlatten = gl.createTexture();
	this.ImgageBrush = gl.createTexture();

	this.mesh = null;
}




OBJ.prototype = {

    constructor: OBJ,

	calculateNeighbors: function(){
		var arr=[];
		
		for(var i in this.Triangles){
			this.Triangles[i].links = [];
			var t = [this.Triangles[i].x,this.Triangles[i].y,this.Triangles[i].z];
			var self=this;
			t.sort(function(a,b){return self.Vertex[a].x-self.Vertex[b].x;});
			arr.push(t);
			var normal = Vector3D.cross(
				Vector3D.sub(this.Vertex[this.Triangles[i].y],this.Vertex[this.Triangles[i].x]),
				Vector3D.sub(this.Vertex[this.Triangles[i].y],this.Vertex[this.Triangles[i].z])
			);
			var nlength = Math.sqrt(Vector3D.dot(normal, normal));
			
			if(nlength<0.000001){
				this.Triangles[i].normal = Vector3D.normalize(this.Vertex[this.Triangles[i].x]);
			}else
			
			{
				normal = Vector3D.normalize(normal);
				this.Triangles[i].normal = normal;
			}
		}
		console.time("ClusterTriangles");
		var xscale=10000;
		
		if(this.mesh){
			xscale = 100000/(this.mesh.boundingBox.xmax - this.mesh.boundingBox.xmin);
		}	
			
		var trianglesByIndex = [];
		for(var i=0;i<this.Vertex.length;i++){
			trianglesByIndex[parseInt(this.Vertex[i].x*xscale)]=[];
		}
		for(var i=0;i<arr.length;i++){
			trianglesByIndex[parseInt(this.Vertex[arr[i][0]].x*xscale)].push(i);
			trianglesByIndex[parseInt(this.Vertex[arr[i][1]].x*xscale)].push(i);
			trianglesByIndex[parseInt(this.Vertex[arr[i][2]].x*xscale)].push(i);
		}
		console.timeEnd("ClusterTriangles");
		
		console.time("Connect");
		var connections = 0;
		for(var t in trianglesByIndex){
			for(var i=0;i<trianglesByIndex[t].length;i++){
				for(var j=i+1;j<trianglesByIndex[t].length;j++){
					
					var t1=trianglesByIndex[t][i];
					var t2=trianglesByIndex[t][j];
					var count=0;
					for(var a in arr[t1]){
						for(var b in arr[t2]){
							var p1 = this.Vertex[arr[t1][a]];
							var p2 = this.Vertex[arr[t2][b]];
							var d2 = (p1.x-p2.x)*(p1.x-p2.x) + (p1.y-p2.y)*(p1.y-p2.y) + (p1.z-p2.z)*(p1.z-p2.z);
									
							if(d2<0.0000001){
								count++;
								if(count==2){
									break;
								}
							}
						}
						if(count==2){
							break;
						}
					}
					if(count ==2)
					{
						if(this.Triangles[t1].links.indexOf(t2)==-1){
							this.Triangles[t1].links.push(t2);
						}
						if(this.Triangles[t2].links.indexOf(t1)==-1){
							this.Triangles[t2].links.push(t1);
						}
						connections++;
					}
				}
			}
		}
		console.log("Connections:", connections);
			/*
			for(var i=0;i<arr.length;i++){
				for(var j=i+1;j<arr.length;j++){
					if(arr[i][0]>arr[j][2] || arr[j][0]>arr[i][2]){
						continue;
					}
					var intersections = 0;
					for(var a =0; a<arr[i].length; a++){
						for(var b =0; b<arr[j].length; b++){
							if(arr[i][a]==arr[j][b]){
								intersections++;
								a++;
								b++;
								break;
							}
						}
						if(intersections==2){
							break;
						}
					}
					//var intersection = arr[i].filter(x => arr[j].includes(x));
					if(intersections==2){
						this.Triangles[i].links.push(j);
						this.Triangles[j].links.push(i);
					}
				}	
			}
			
			
		}*/
		/*
		for(var i=0;i<arr.length;i++){
			for(var j=i+1;j<arr.length;j++){
				if(arr[i][0]>arr[j][2] || arr[j][0]>arr[i][2]){
					continue;
				}
				var intersections = 0;
				for(var a =0; a<arr[i].length; a++){
					for(var b =0; b<arr[j].length; b++){
						if(arr[i][a]==arr[j][b]){
							intersections++;
							a++;
							b++;
							break;
						}
					}
					if(intersections==2){
						break;
					}
				}
				//var intersection = arr[i].filter(x => arr[j].includes(x));
				if(intersections==2){
					this.Triangles[i].links.push(j);
					this.Triangles[j].links.push(i);
				}
			}	
		}*/
		console.timeEnd("Connect");
		this.clusterAngle = undefined;
	},
	calculateClusters: function(angle){
		if(undefined !== this.clusterAngle && this.clusterAngle == angle){
			return;
		}
		this.clusterAngle = angle;
		var cosAngle = Math.cos(angle*Math.PI/180);
		for(var i in this.Triangles){
			this.Triangles[i].cluster = -1;
		}
		this.Clusters = [];
		this.ClustersObjs = [];
		this.ClusterEdges = [];
		this.ClusterEdgesIndices = [];
		function bfs( start, cluster ) {
			this.Clusters[clusterNo] = [start];
			var nodes = this.Triangles;
			var listToExplore = [ start ];
			nodes[ start ].cluster = cluster;

			while ( listToExplore.length > 0 ) {
				var nodeIndex = listToExplore.shift();
				for(var i in nodes[ nodeIndex ].links){
					var childIndex = nodes[ nodeIndex ].links[i];
					if ( nodes[ childIndex ].cluster == -1 && nodes[ childIndex ].normal !== undefined) {
						if(cosAngle < Math.min(Vector3D.dot(nodes[ nodeIndex ].normal, nodes[ childIndex ].normal),1))
						{
							nodes[ childIndex ].cluster = cluster;
							this.Clusters[clusterNo].push(childIndex);
							listToExplore.push( childIndex );
						}else{
							var edge = [childIndex, nodeIndex];
							edge.sort();
							this.ClusterEdges.push(edge);
						}
					}
				}
			}
		};
		var clusterNo =0;
		for(var i=0;i<this.Triangles.length;i++){
			if(this.Triangles[i].normal !== undefined){
				if(this.Triangles[i].cluster == -1){
					bfs.call(this, i, clusterNo);
					clusterNo++;
				}
			}
		}
		
		for(var i in this.ClusterEdges){
			var t1=this.Triangles[this.ClusterEdges[i][0]];
			var t2=this.Triangles[this.ClusterEdges[i][1]];
			if(t1.cluster==t2.cluster){
				continue;
			}
			var arr=["x","y","z"];
			var count=0;
			for(var a in arr){
				for(var b in arr){
					var p1 = this.Vertex[t1[arr[a]]];
					var p2 = this.Vertex[t2[arr[b]]];
					var d2 = (p1.x-p2.x)*(p1.x-p2.x) + (p1.y-p2.y)*(p1.y-p2.y) + (p1.z-p2.z)*(p1.z-p2.z);
							
					if(d2<0.0000001){
						count++;
						this.ClusterEdgesIndices.push(t1[arr[a]]);
						if(count==2){
							break;
						}
					}
				}
				if(count==2){
					break;
				}
			}
		}
		
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndexEdgesLines);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(this.ClusterEdgesIndices), gl.STATIC_DRAW);
		console.log("Clusters count:", this.Clusters.length);
		/*
		for(var i in this.Clusters){
			this.ClustersObjs[i] = {
				BufferTexture: this.BufferTexture,
				BufferIndex:[]
			}
		
			for(var j in this.Clusters[i]){
				this.ClustersObjs[i].BufferIndex.push(this.Clusters[i]);
			}
		}*/
	},
	
    initSpehere: function (gl, rings, segments, radius, baseColor)
	{
		this.mesh = null;
		var vertexPositionData = [];
		var normalData = [];
		var textureCoordData = [];
		var colorData = [];

		for (var ringsNumber = 0; ringsNumber <= rings; ringsNumber++) 
		{
			var theta = ringsNumber * Math.PI / rings;
			var sinTheta = Math.sin(theta);
			var cosTheta = Math.cos(theta);

			for (var segmentsNumber = 0; segmentsNumber <= segments; segmentsNumber++) 
			{
				var phi = segmentsNumber * 2 * Math.PI / segments;
				var sinPhi = Math.sin(phi);
				var cosPhi = Math.cos(phi);
				
				var x = cosPhi * sinTheta;
				var y = cosTheta;
				var z = sinPhi * sinTheta;
				var u = 1 - (segmentsNumber / segments);
				var v = 1 - (ringsNumber / rings);

				normalData.push(x);
				normalData.push(y);
				normalData.push(z);

				textureCoordData.push(u);
				textureCoordData.push(v);



				vertexPositionData.push(radius * x);
				vertexPositionData.push(radius * y);
				vertexPositionData.push(radius * z);

				colorData.push(baseColor[0]);
				colorData.push(baseColor[1]);
				colorData.push(baseColor[2]);
				colorData.push(baseColor[3]);

				
				this.Textures.push(new Vector2D(u, v));
				this.Vertex.push(new Vector3D(radius * x, radius * y, radius * z));
			}
		}
		
		this.Normals = normalData;
		
		var indexData = [];
		for (var ringsNumber = 0; ringsNumber < rings; ringsNumber++) 
		{
			for (var segmentsNumber = 0; segmentsNumber < segments; segmentsNumber++) 
			{
				var first = (ringsNumber * (segments + 1)) + segmentsNumber;
				var second = first + segments + 1;

				indexData.push(first);
				indexData.push(second);
				indexData.push(first + 1);

				indexData.push(second);
				indexData.push(second + 1);
				indexData.push(first + 1);

				this.Triangles.push(new Vector3D(first, second, first + 1));
				this.Triangles.push(new Vector3D(second, second + 1 , first + 1));
			}
		}
		
		
		var LinesArray = [];
		//Wireframe
		for(var i =0; i< indexData.length; i = i+ 3){
			LinesArray.push(indexData[i]);
			LinesArray.push(indexData[i+1]);

			LinesArray.push(indexData[i+1]);
			LinesArray.push(indexData[i+2]);

			LinesArray.push(indexData[i]);
			LinesArray.push(indexData[i+2]);
		};


		//Vertex array!!!
		var VertexArray = [];
		for(var i =0; i< indexData.length; i+=3){
			VertexArray.push(indexData[i]);
			VertexArray.push(indexData[i+1]);
			VertexArray.push(indexData[i+2]);
		}



		//Normals!!!
		var vertexLineNormal = [];
		var indexLineNormal = [];
		for(var i = 0, j = 0; i< vertexPositionData.length; i+=3){
			//First point
			vertexLineNormal.push(vertexPositionData[i]); 					
			vertexLineNormal.push(vertexPositionData[i+1]); 				
			vertexLineNormal.push(vertexPositionData[i+2]); 				

			//End point
			vertexLineNormal.push(vertexPositionData[i] + normalData[i] * 0.05);
			vertexLineNormal.push(vertexPositionData[i+1] + normalData[i+1] * 0.05);
			vertexLineNormal.push(vertexPositionData[i+2] + normalData[i+2] * 0.05);

			//indexes
			indexLineNormal.push(j); ++j;
			indexLineNormal.push(j); ++j;
		}
		  
		this.initBuffers(vertexPositionData, normalData, textureCoordData, vertexLineNormal, indexData, LinesArray, VertexArray, indexLineNormal);
		this.calculateNeighbors();
		this.calculateClusters(20);
	},

	
	loadModel:  function(data){
		this.blockRender = true;
		console.log("begin loading");
		loadingSpinner(true, "Parse File");
		setTimeout(async () => {
			switch(OBJobject.extension){
				case "obj":
					var result = parseOBJ(data, true);
					if(!result){
						loadingSpinner(true, "Processing on external service");
						 var myHeaders = new Headers();
						myHeaders.append("Content-Type", "application/x-www-form-urlencoded");
						var formdata = new FormData();
						formdata.append("", data);
						var response = await fetch(settings.ProcessObjString, {method:"POST", body:formdata});
						data = await response.text(); // читаем ответ в формате JSON
						loadingSpinner(true, "Parse File");
						setTimeout(()=>{
							result = parseOBJ(data, false);	
							this.mesh = result;
						},0);
					}else{
						this.mesh = result;
					}
					break;
				case "stl":
					this.mesh = parseSTL(data, false);
					break;				
				default:
					loadingSpinner(false);
					return;
			}
			this.needInit = true;
		},0);
	},
	initModel: function(){
	
		loadingSpinner(true, "Init Model: Prepare geometry");
		
		this.Vertex = [];
		this.Normals = [];
		this.Textures = [];
		this.Triangles = [];
		
		if (this.mesh.textureCoordData.length == 0)
		{
			this.hasTextCoords = false;
			var V = [];
			var N = [];
			var LA= [];
			
			for(var i=0;i<this.mesh.indexData.length; i++)
			{
				var j = this.mesh.indexData[i];
				V.push(this.mesh.vertexPositionData[3*j]);
				V.push(this.mesh.vertexPositionData[3*j+1]);
				V.push(this.mesh.vertexPositionData[3*j+2]);
			}
			this.mesh.vertexPositionData = V;

			if ( this.mesh.normalData.length > 0)
			{
				if(this.mesh.hasOwnNormals){
					for(var i=0;i<this.mesh.indexData.length; i++)
					{
						var j = this.mesh.indexData[i];
						N.push(this.mesh.normalData[3*j]);
						N.push(this.mesh.normalData[3*j+1]);
						N.push(this.mesh.normalData[3*j+2]);
					}
				} else{
					for(var i=0;i<this.mesh.indexData.length; i++)
					{
						var j = this.mesh.indexData[i];
						N.push(this.mesh.normalData[3*j]);
						N.push(this.mesh.normalData[3*j+1]);
						N.push(this.mesh.normalData[3*j+2]);
						N.push(this.mesh.normalData[3*j]);
						N.push(this.mesh.normalData[3*j+1]);
						N.push(this.mesh.normalData[3*j+2]);
						N.push(this.mesh.normalData[3*j]);
						N.push(this.mesh.normalData[3*j+1]);
						N.push(this.mesh.normalData[3*j+2]);
					}
				}
				this.mesh.normalData = N;
			}
			
			if (this.mesh.LinesArray.length)
			{
				for(var i=0;i<this.mesh.indexData.length; i+=3)
				{
					LA.push(i);
					LA.push(i+1);
					LA.push(i+1);
					LA.push(i+2);
					LA.push(i+2);
					LA.push(i);
				}
				
			}
			this.mesh.LinesArray = LA;
			
			// generate uv-map
			var n = this.mesh.indexData.length/3;
			var k = 0;
			var w = 0;
			while (k < n)
			{
				w++;
				k = w*w;
			}
			if (w&1) 		
			{		
				w++;		
				k = w*w;		
			}
			var h = w;//Math.ceil(w/2);
			// k is the next power of two, and w (width) its square root --- h (height) is half of the width
			for(var i=0;i<n; i++)
			{
				// 1D index to 2D index
				var y0 = Math.floor(i/w);
				var x0 = i%w;
				var y1 = y0 + 1.0;
				var x1 = x0 + 2.0;
				
				// normalizing to 0,1
				y0 = y0/h;
				y1 = y1/h;
				x0 = x0/w;
				x1 = x1/w;
				
				// 10% of separation
				var sep = 0.1;
				var yinc = (y1-y0) * sep;
				var xinc = (x1-x0) * sep;

				// texture coordinates in ccw order
				this.mesh.textureCoordData.push(x0 + 2*xinc);
				this.mesh.textureCoordData.push(y0 + yinc);
				this.mesh.textureCoordData.push(x1 - xinc);
				this.mesh.textureCoordData.push(y0 + yinc);
				this.mesh.textureCoordData.push(x1 - xinc);
				this.mesh.textureCoordData.push(y1 - 2*yinc);

				if (++i == n) break;
				
				this.mesh.textureCoordData.push(x0 + xinc);
				this.mesh.textureCoordData.push(y0 + 2*yinc);
				this.mesh.textureCoordData.push(x1 - 2*xinc);
				this.mesh.textureCoordData.push(y1 - yinc);
				this.mesh.textureCoordData.push(x0 + xinc);
				this.mesh.textureCoordData.push(y1 - yinc);
			}
			
			var I = [];
			for(var i=0;i<this.mesh.indexData.length; i++)
				I.push(i);
			this.mesh.indexData = I;
			this.mesh.VertexArray = I;
			
			for(var i=0;i<this.mesh.indexData.length; i +=3)
				this.Triangles.push(new Vector3D(i, i+1, i+2));
			
			for(var i=0;i<this.mesh.textureCoordData.length; i +=2)
				this.Textures.push(new Vector3D(this.mesh.textureCoordData[i],this.mesh.textureCoordData[i+1]));
			
			for(var i=0;i<this.mesh.vertexPositionData.length; i +=3)
				this.Vertex.push(new Vector3D(this.mesh.vertexPositionData[i],
											  this.mesh.vertexPositionData[i+1], 
											  this.mesh.vertexPositionData[i+2]));
			
		}

			
		else
		{
			this.hasTextCoords = (this.mesh.hasOwnTexCoords==true) ? true:false;
		
			for(var i=0;i<this.mesh.vertexPositionData.length; i +=3){
				this.Vertex.push(new Vector3D(this.mesh.vertexPositionData[i],this.mesh.vertexPositionData[i+1], this.mesh.vertexPositionData[i+2]));
			}


			for(var i=0;i<this.mesh.textureCoordData.length; i +=2)
				this.Textures.push(new Vector3D(this.mesh.textureCoordData[i],this.mesh.textureCoordData[i+1]));

			for(var i=0;i<this.mesh.indexData.length; i +=3){
				this.Triangles.push(new Vector3D(this.mesh.indexData[i],this.mesh.indexData[i+1], this.mesh.indexData[i+2]));
			}
				
		}
		
		this.Normals = this.mesh.normalData;
		
		loadingSpinner(true, "Init Model: Analyse surface");
		setTimeout(() => {
			this.calculateNeighbors();
			this.calculateClusters(20);
			
			this.initBuffers(this.mesh.vertexPositionData, this.mesh.normalData, this.mesh.textureCoordData, 
						this.mesh.vertexLineNormal, this.mesh.indexData, this.mesh.LinesArray, 
						this.mesh.VertexArray, this.mesh.indexLineNormal);
						
						
						
						
			this.loadTexture(gl);
			historyClear();					
			this.blockRender = false;
			this.needInit = false;
			loadingSpinner(false);
		},0);
		
	},

	


	getTextureBytes: function(gl)
	{
		//gl.bindTexture(gl.TEXTURE_2D, this.texture);
		var pixels = new Uint8Array(this.textureSize[0] * this.textureSize[1] * 4);
		
		gl.viewport(0, 0, this.textureSize[0], this.textureSize[1]);

		//Bind framebuffer
    	gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);

    	//Set render texture
    	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);

		if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) == gl.FRAMEBUFFER_COMPLETE) 
		  gl.readPixels(0, 0, this.textureSize[0], this.textureSize[1], gl.RGBA, gl.UNSIGNED_BYTE, pixels);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	    gl.bindTexture(gl.TEXTURE_2D, null);
    	gl.bindFramebuffer(gl.FRAMEBUFFER, null);		
		gl.viewport(0, 0, WindowWidth, WindowHeight);
		return pixels;
	},
	
	setTextureBytes: function(gl,bytes)
	{
		gl.bindTexture(gl.TEXTURE_2D, this.texture);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.textureSize[0], this.textureSize[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
		gl.bindTexture(gl.TEXTURE_2D, null);
	},
	
	pixelsToPNG: function(pixels)
	{
		var canvas = document.createElement('canvas');
		canvas.width = this.textureSize[0];
		canvas.height = this.textureSize[1];
		var ctx = canvas.getContext("2d");

		var imageData = ctx.createImageData(this.textureSize[0], this.textureSize[1]);
		for(var i = 0; i < imageData.data.length; i+=4) 
		{
			imageData.data[i + 0] = pixels[i + 0];
			imageData.data[i + 1] = pixels[i + 1];
			imageData.data[i + 2] = pixels[i + 2];
			imageData.data[i + 3] = pixels[i + 3];
		}

		ctx.putImageData(imageData,0,0);
		//return ctx.getCanvasImage('png');
		var ret = canvas.toDataURL("image/png");	
		ret = ret.substr(22);
		ret = atob(ret);
		return ret;		
	},
	

	
	objToString: function()
	{
		var data = "# created by BigBrain3D\n";
		if (this.hasTextCoords == false)
			data += "# texture coordinates generated!\n";
		data += "mtllib ./SimplyColor3D_PaintedModel.mtl\n";
		// writting vertexes
		var n = this.Vertex.length;
		for (var i=0; i<n; i++)
		{
			data += "v " + this.Vertex[i].x + " " + this.Vertex[i].y + " " + this.Vertex[i].z + "\n";
		}
		
		// writing normals
		n = this.Normals.length;
		for (var i=0; i<n; i+=3)
		{
			data += "vn " + this.Normals[i] + " " + this.Normals[i+1] + " " + this.Normals[i+2] + "\n";
		}
		
		// writing texture coordinates
		n = this.Textures.length;
		for (var i=0; i<n; i++)
		{
			data += "vt " + this.Textures[i].x + " " + (1.0-this.Textures[i].y) + "\n";
		}
		
		// writing triangles coordinates
		n = this.Triangles.length;
		for (var i=0; i<n; i++)
		{
			var I=(parseInt(this.Triangles[i].x)+1), J=(parseInt(this.Triangles[i].y)+1),K = (parseInt(this.Triangles[i].z)+1);
			data += "f " + I + "/" + I + "/"+ I +  " " + J + "/" + J + "/"+ J +  " "+ K + "/" + K + "/"+ K +  "\n";
		}
		return data;
	},
	
	exportROV: function(gl)
	{
			var zip = new JSZip();
			if (zip == null)
			{
				alert("Error creating zipe file object");
				return false;
			}
			var data = this.objToString();
			if (data == null)
			{
				zip = null;
				alert("No mesh in memory!");
				return false;
			}
			var pixels = this.getTextureBytes(gl);
			if (pixels ==  null)
			{
				zip = null;
				data = null;
				alert("Cannot get pixels of texture memory!");
				return false;
			}
			
			zip.file("SimplyColor3D_PaintedModel.obj", data);
			zip.file("SimplyColor3D_PaintedModel.png", this.pixelsToPNG(pixels), {binary:true}/*, {base64: true}*/);
			//zip.file()
			//var img = zip.folder("images");
			//img.file("smile.gif", imgData, {base64: true});
			zip.generateAsync({type:"blob",
							   compression: "DEFLATE",
							   compressionOptions: {level: 9}}).then
			(
				function(content) 
				{
					// see FileSaver.js
					saveAs(content, "SimplyColor3D_PaintedModel.zip");
				}
			);			
		
	},	
	
	saveOBJ : function()
	{
		var data = this.objToString();
		
		//Creas un link para descagar la broma
		var a = window.document.createElement("a");
		a.href = window.URL.createObjectURL(
			new Blob([data], { type: 'plain/text'})
		);
		a.download = "SimplyColor3D_PaintedModel" + ".obj";

		//Le haces click
		document.body.appendChild(a);
		a.click();

		//Eliminas el link
		document.body.removeChild(a);

		//Ignorar
		a = null;
		data = null;
		//exporter = null;
		//scale = null;
		//quaternion = null;
		//position = null;		
	},
		
	
	initBuffers: function(vertexPositionData, normalData, textureCoordData, vertexLineNormal, indexData, LinesArray, VertexArray, indexLineNormal){
		//Data size
		this.Buffer.numItems = vertexPositionData.length;
		this.Buffer.itemSize = 3;

		this.BufferIndex.numItems = indexData.length;
		this.BufferIndex.itemSize = 1;

		this.BufferNormal.numItems = normalData.length;
		this.BufferNormal.itemSize = 3;

		this.BufferLineNormal.numItems = vertexLineNormal.length;
		this.BufferLineNormal.itemSize = 3;

		this.BufferTexture.numItems = textureCoordData.length;
		this.BufferTexture.itemSize = 2;

		this.BufferIndexLines.numItems = LinesArray.length;
		this.BufferIndexLines.itemSize = 1;

		this.BufferIndexVertex.numItems = VertexArray.length;
		this.BufferIndexVertex.itemSize = 1;

		this.BufferIndexVertexNormal.numItems = indexLineNormal.length;
		this.BufferIndexVertexNormal.itemSize = 1;


		//Information buffers
		gl.bindBuffer(gl.ARRAY_BUFFER, this.Buffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertexPositionData), gl.STATIC_DRAW);

		gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferNormal);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normalData), gl.STATIC_DRAW);

		gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferTexture);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(textureCoordData), gl.STATIC_DRAW);

		gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferLineNormal);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertexLineNormal), gl.STATIC_DRAW);

		//Index buffers
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndex);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indexData), gl.STATIC_DRAW);

		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndexLines);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(LinesArray), gl.STATIC_DRAW);

		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndexVertex);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(VertexArray), gl.STATIC_DRAW);

		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndexVertexNormal);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indexLineNormal), gl.STATIC_DRAW);


		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
		gl.bindBuffer(gl.ARRAY_BUFFER, null);
	},
	

	drawWireframe: function(gl, vertexLocation, normalLocation, textureLocation){
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndexLines); 
		
		//Set attributes
		if(vertexLocation != -1){
			gl.bindBuffer(gl.ARRAY_BUFFER, this.Buffer); 
			gl.vertexAttribPointer(vertexLocation, 3, gl.FLOAT, false, 0, 0); 
		}
		if(normalLocation != -1){
			gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferNormal);  
			gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, 0, 0);
		}
		if(textureLocation != -1){
			gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferTexture); 
			gl.vertexAttribPointer(textureLocation, 2, gl.FLOAT, false, 0, 0); 
		} 
		

		//gl.drawElements(gl.LINES, BufferIndex.numItems, gl.UNSIGNED_SHORT, 0);
		gl.drawElements(gl.LINES, this.BufferIndexLines.numItems, gl.UNSIGNED_INT, 0);
		
	},
	drawEdges: function(gl, vertexLocation, normalLocation, textureLocation){
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndexEdgesLines); 
		//Set attributes
		if(vertexLocation != -1){
			gl.bindBuffer(gl.ARRAY_BUFFER, this.Buffer); 
			gl.vertexAttribPointer(vertexLocation, 3, gl.FLOAT, false, 0, 0); 
		}
		if(normalLocation != -1){
			gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferNormal);  
			gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, 0, 0);
		}
		if(textureLocation != -1){
			gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferTexture); 
			gl.vertexAttribPointer(textureLocation, 2, gl.FLOAT, false, 0, 0); 
		} 
		

		//gl.drawElements(gl.LINES, BufferIndex.numItems, gl.UNSIGNED_SHORT, 0);
		gl.drawElements(gl.LINES, this.ClusterEdgesIndices.length, gl.UNSIGNED_INT, 0);
		
	},
	
	
	draw: function(gl, vertexLocation, normalLocation, textureLocation){
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndex);
		
		//Set attributes
		if(vertexLocation != -1){
			gl.bindBuffer(gl.ARRAY_BUFFER, this.Buffer); 
			gl.vertexAttribPointer(vertexLocation, 3, gl.FLOAT, false, 0, 0); 
		}
		if(normalLocation != -1){
			gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferNormal);  
			gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, 0, 0);
		}
		if(textureLocation != -1){
			gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferTexture); 
			gl.vertexAttribPointer(textureLocation, 2, gl.FLOAT, false, 0, 0); 
		}
		
		
		//Draw
		gl.drawElements(gl.TRIANGLES, this.BufferIndex.numItems, gl.UNSIGNED_INT, 0);
	},


	drawVertex: function(gl, vertexLocation){
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndexLines);
		
		//Set attributes
		if(vertexLocation != -1){
			gl.bindBuffer(gl.ARRAY_BUFFER, this.Buffer); 
			gl.vertexAttribPointer(vertexLocation, 3, gl.FLOAT, false, 0, 0);
		}		
		
		//Draw
		gl.drawElements(gl.POINT, this.BufferIndexLines.numItems, gl.UNSIGNED_INT, 0);

	},


	drawNormal: function(gl, vertexLocation){
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.BufferIndexVertexNormal);
		
		//Set attributes
		if(vertexLocation != -1){
			gl.bindBuffer(gl.ARRAY_BUFFER, this.BufferLineNormal); 
			gl.vertexAttribPointer(vertexLocation, 3, gl.FLOAT, false, 0, 0);
		}		
		
		//Draw
		gl.drawElements(gl.LINES, this.BufferIndexVertexNormal.numItems, gl.UNSIGNED_INT, 0);

	},

	/** Load a texture from an image */
	loadFromImage: function(gl,image){
		this.textureSize[0] = image.width;
		this.textureSize[1] = image.height;

		// Bind the texture the target (TEXTURE_2D) of the active texture unit.
		gl.bindTexture(gl.TEXTURE_2D, this.texture);
		// Flip the image's Y axis to match the WebGL texture coordinate space.
		//gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
		//gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);


		gl.bindTexture(gl.TEXTURE_2D, null);

		this.createFlattenTexture();
	
	},
	loadFromImageBrush: function (gl, image) {

	

		// Bind the texture the target (TEXTURE_2D) of the active texture unit.
		gl.bindTexture(gl.TEXTURE_2D, this.ImgageBrush);
		// Flip the image's Y axis to match the WebGL texture coordinate space.
		//gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
		//gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);


		gl.bindTexture(gl.TEXTURE_2D, null);

	},
	
	
	saveTexture: function(gl)
	{
		var pixels = this.getTextureBytes(gl);

    	//gl.viewport(0, 0, windowswidth, windowsheight); joder...no tengo idea de estos sizes

		//gl.readBuffer(gl.BACK);
		//gl.readPixels(0, 0, this.textureSize[0], this.textureSize[1], gl.RGBA, gl.UNSIGNED_BYTE, pixels);
		//gl.getTexImage(gl.TEXTURE_2D, 0, gl.RGBA,  gl.UNSIGNED_BYTE, pixels);
/*
		var canvas = document.createElement('canvas');
		canvas.width = this.textureSize[0];
		canvas.height = this.textureSize[1];
		var ctx = canvas.getContext("2d");
		var imageData = ctx.createImageData(this.textureSize[0], this.textureSize[1]);
		for(var i = 0; i < imageData.data.length; i+=4) {
			imageData.data[i + 0] = pixels[i + 0];
			imageData.data[i + 1] = pixels[i + 1];
			imageData.data[i + 2] = pixels[i + 2];
			imageData.data[i + 3] = pixels[i + 3];
		}

		ctx.putImageData(imageData,0,0);
		window.open(canvas.toDataURL("image/png"));
		canvas.remove();
	*/

		var canvas = document.createElement('canvas');
		canvas.width = this.textureSize[0];
		canvas.height = this.textureSize[1];
		var ctx = canvas.getContext("2d");

		var imageData = ctx.createImageData(this.textureSize[0], this.textureSize[1]);
		for(var i = 0; i < imageData.data.length; i+=4) {
			imageData.data[i + 0] = pixels[i + 0];
			imageData.data[i + 1] = pixels[i + 1];
			imageData.data[i + 2] = pixels[i + 2];
			imageData.data[i + 3] = pixels[i + 3];
		}

		ctx.putImageData(imageData,0,0);
/*
		var download = document.createElement('a');
		download.href = canvas.toDataURL("image/png");
		download.download = "image";
		download.click();
		canvas.remove();
		download.remove();
		*/
                //document.getElementById("theimage").src = canvas.toDataURL();
                //Canvas2Image.saveAsPNG(canvas);
		//var image = canvas.toDataURL();

		var link = document.createElement('a');
		link.href = canvas.toDataURL();
		link.download = "SimplyColor3D_PaintedModel" + ".png";

		// create a mouse event
		var event = new MouseEvent('click');

		pixels = null;
		
		gl.viewport(0, 0, WindowWidth, WindowHeight);

		// dispatching it will open a save as dialog in FF
		link.dispatchEvent(event);		
		pixels = null;
		
		//gl.viewport(0, 0, WindowWidth, WindowHeight);
	},

	loadTexture: function(gl)
	{
		gl.bindTexture(gl.TEXTURE_2D, this.texture);
		var buffer;
		
		this.textureSize[0] = this.textureSize[1] = this.texsize;
		buffer = new Uint8Array(this.textureSize[0] * this.textureSize[1] * 4);
		var n = this.textureSize[1] * this.textureSize[0] * 4;
		for (var i = 0; i < n; ++i) 
			buffer[i] = ( (i % 4) == 3) ? 255:200;
		/*
		var v = 16;
		var h = 16;
		var bv = 1;
		var bh = 1;
		for (var i = 0; i < this.textureSize[1]; ++i) 
		{
			if ( (i % v) == 0)
				bv = !bv;
			for (var j = 0; j < this.textureSize[0]; ++j) 
			{
				if ( (j % h) == 0)
					bh = !bh;
				var pos = i * this.textureSize[0] * 4 + j * 4;
				var white = bv ^ bh;
				
				if (this.hasTextCoords == true && white==1)
				{
					//white
					buffer[pos + 0] = 255;
					buffer[pos + 1] = 255;
					buffer[pos + 2] = 255;
					buffer[pos + 3] = 255;
				}
				else 
				{
					//black
					buffer[pos + 0] = 200;
					buffer[pos + 1] = 200;
					buffer[pos + 2] = 200;
					buffer[pos + 3] = 255;
				}
			}
		}	*/
			
		



		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.textureSize[0], this.textureSize[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, buffer);

		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		//gl.generateMipmap(gl.TEXTURE_2D);
		gl.bindTexture(gl.TEXTURE_2D, null);

		this.createFlattenTexture();
		historyClear();
	},

	clearTexture: function(gl)
	{
		gl.bindTexture(gl.TEXTURE_2D, this.texture);
		var buffer;
		
		this.textureSize[0] = this.textureSize[1] = this.texsize;
		buffer = new Uint8Array(this.textureSize[0] * this.textureSize[1] * 4);
		var n = this.textureSize[1] * this.textureSize[0] * 4;
		var color = hexToRgb (Brush.brushColor);
		for (var i = 0; i < n; i += 4) 
		{
			buffer[i] = color.r;
			buffer[i+1] = color.g;
			buffer[i+2] = color.b;
			buffer[i+3] = 255;
		}

		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.textureSize[0], this.textureSize[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, buffer);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		//gl.generateMipmap(gl.TEXTURE_2D);
		gl.bindTexture(gl.TEXTURE_2D, null);

		//this.createFlattenTexture();
	},
	
	
	createFlattenTexture: function(){
		let buffer2 =new Float32Array(this.textureSize[0] * this.textureSize[1] * 4);

		for(let i=0;i<this.Triangles.length;++i){
			let i0 = this.Triangles[i].x;
			let i1 = this.Triangles[i].y;
			let i2 = this.Triangles[i].z;

			let a = {u: this.Textures[i0].x * this.textureSize[0], v: this.Textures[i0].y * this.textureSize[1], x: this.Vertex[i0].x, y: this.Vertex[i0].y, z: this.Vertex[i0].z};
			let b = {u: this.Textures[i1].x * this.textureSize[0], v: this.Textures[i1].y * this.textureSize[1], x: this.Vertex[i1].x, y: this.Vertex[i1].y, z: this.Vertex[i1].z};
			let c = {u: this.Textures[i2].x * this.textureSize[0], v: this.Textures[i2].y * this.textureSize[1], x: this.Vertex[i2].x, y: this.Vertex[i2].y, z: this.Vertex[i2].z};

			fill(a, b, c, this.textureSize[0], this.textureSize[1], buffer2);
		}

		gl.bindTexture(gl.TEXTURE_2D, this.textureFlatten);	

		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, this.textureSize[0], this.textureSize[1], 0, gl.RGBA, gl.FLOAT, buffer2);

		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);

		gl.bindTexture(gl.TEXTURE_2D, null);
	},

	bindTexture: function(){
		gl.bindTexture(gl.TEXTURE_2D, this.texture);
	},
	BeforeBind: function (gl) {
		//gl.viewport(0, 0, this.textureSize[0], this.textureSize[1]);

		//Bind framebuffer
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);

		gl.disable(gl.DEPTH_TEST);
		//gl.enable(gl.BLEND);
		//gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

		//Set render texture
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);
	},
	AfterBind: function (gl) {
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);

		//gl.viewport(0, 0, windowswidth, windowsheight);
	},
	bindBrush: function () {
		gl.bindTexture(gl.TEXTURE_2D, this.ImgageBrush);
	},
	RendertoTexture: function (gl, quad, shader, windowswidth, windowsheight, blurTexture, projTexture, projMat) {

		gl.viewport(0, 0, this.textureSize[0], this.textureSize[1]);

		//Bind framebuffer
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);

		gl.disable(gl.DEPTH_TEST);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

		//Set render texture
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);


		//Set texture to display
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, projTexture);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, this.textureFlatten);

		shader.bind(gl);


		gl.enableVertexAttribArray(shader.getAttLoc("aVertexPos"));
		gl.enableVertexAttribArray(shader.getAttLoc("aTexturePosition"));


		var orthoMat = makeOrtho(0.0, 1.0, 0.0, 1.0, -1.0, 1.0);

		gl.uniformMatrix4fv(shader.getUniformLoc("MVPMat"), false, new Float32Array(projMat.flatten()));	//Projection Matrix
		gl.uniformMatrix4fv(shader.getUniformLoc("OrthoMat"), false, new Float32Array(orthoMat.flatten()));	//Projection Matrix
		gl.uniform1i(shader.getUniformLoc("texProj"), 0);
		gl.uniform1i(shader.getUniformLoc("originalProjCoord"), 1);


		var color = hexToRgb(blurTexture.brushColor);
		gl.uniform3f(shader.getUniformLoc("color"), color.r / 255, color.g / 255, color.b / 255);
		//gl.uniform2f(shader.getUniformLoc("textSize"), this.textureSize[0], this.textureSize[1]);


		quad.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));



		gl.disableVertexAttribArray(shader.getAttLoc("aVertexPos"));
		gl.disableVertexAttribArray(shader.getAttLoc("aTexturePosition"));



		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.disable(gl.BLEND);
		gl.enable(gl.DEPTH_TEST);
		//Bind default framebuffer
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);

		gl.viewport(0, 0, windowswidth, windowsheight);
	},
	RendertoTextureNew: function (gl, quad, shader, windowswidth, windowsheight, blurTexture, projTexture, projMat, orthoMatrix, uViewMatrix, uModelMatrix, shaderTextureFS ,x, y) {


		gl.viewport(0, 0, this.textureSize[0], this.textureSize[1]);

		//Bind framebuffer
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);

		gl.disable(gl.DEPTH_TEST);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

		//Set render texture
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);


		//Set texture to display
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, projTexture);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, this.textureFlatten);
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, this.ImgageBrush);
		shader.bind(gl);


		gl.enableVertexAttribArray(shader.getAttLoc("aVertexPos"));
		gl.enableVertexAttribArray(shader.getAttLoc("aTexturePosition"));


		var orthoMat = makeOrtho(0.0, 1.0, 0.0, 1.0, -1.0, 1.0);
		 orthoMatrix = makeOrtho(0.0, 1, 0.0, 1, -1.0, 1.0);

		var trans = Matrix.glTranslate($V([-0.5, -0.5, 0.0]));
		var scale = Matrix.glScale($V([this.textureSize[0] * 0.05, this.textureSize[1] * 0.05, 1.0]));
		uModel =  Matrix.glTranslate($V([x * this.textureSize[0], y * this.textureSize[1], 0.0])).x(scale.x(trans));

		gl.uniformMatrix4fv(shader.getUniformLoc("MVPMat"), false, new Float32Array(projMat.flatten()));	//Projection Matrix
		gl.uniformMatrix4fv(shader.getUniformLoc("OrthoMat"), false, new Float32Array(orthoMat.flatten()));	//Projection Matrix
		
		gl.uniformMatrix4fv(shader.getUniformLoc("uPMatrix"), false, new Float32Array(orthoMatrix.flatten()));
		uViewMatrix= Matrix.I(4);
		gl.uniformMatrix4fv(shader.getUniformLoc("uViewMatrix"), false, new Float32Array(uViewMatrix.flatten()));
		gl.uniformMatrix4fv(shader.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));

		gl.uniform1i(shader.getUniformLoc("texProj"), 0);
		gl.uniform1i(shader.getUniformLoc("originalProjCoord"), 1);
		gl.uniform1i(shader.getUniformLoc("TextureBrush"), 2);

		var color = hexToRgb(blurTexture.brushColor);
		gl.uniform3f(shader.getUniformLoc("color"), color.r / 255, color.g / 255, color.b / 255);
		//gl.uniform2f(shader.getUniformLoc("textSize"), this.textureSize[0], this.textureSize[1]);
		var projtext = makeLookAt(0.0, 0.0, 10.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0);
		gl.uniformMatrix4fv(shader.getUniformLoc("u_textureMatrix"), false, new Float32Array(projtext.flatten()));

		gl.uniform1i(shader.getUniformLoc("light"), menuText.light);
		gl.uniform1i(shader.getUniformLoc("textureEnable"), menuText.texture);
		gl.uniform1i(shader.getUniformLoc("tex"), 0);
		gl.uniform1i(shader.getUniformLoc("u_projectedTexture"), 2);

		quad.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));



		gl.disableVertexAttribArray(shader.getAttLoc("aVertexPos"));
		gl.disableVertexAttribArray(shader.getAttLoc("aTexturePosition"));



		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.disable(gl.BLEND);
		gl.enable(gl.DEPTH_TEST);
		//Bind default framebuffer
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);

		gl.viewport(0, 0, windowswidth, windowsheight);
	},
	createImageFromTexturegl: function (gl ) {
		this.createImageFromTexture(gl, this.texture, this.textureSize[0], this.textureSize[1]);
    },
	createImageFromTexture:function(gl, texture, width, height) {
	// Create a framebuffer backed by the texture
	var framebuffer = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);

	// Read the contents of the framebuffer
	var data = new Uint8Array(width * height * 4);
	gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data);
    
	gl.deleteFramebuffer(framebuffer);

	// Create a 2D canvas to store the result 
	var canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	var context = canvas.getContext('2d');

	// Copy the pixels to a 2D canvas
	var imageData = context.createImageData(width, height);
		imageData.data.set(data);
	context.putImageData(imageData, 0, 0);

	var img = new Image();

	
		img.src = canvas.toDataURL();
		//var strData = canvas.toDataURL("image/png");
		//document.getElementById("downLink").href = strData;
		//document.getElementById("downLink").click();
	return img;
	},
	GetImagedata: function (gl, texture, width, height) {
		// Create a framebuffer backed by the texture
		var framebuffer = gl.createFramebuffer();
		gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);

		// Read the contents of the framebuffer
		var data = new Float32Array(width * height * 4);
		gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, data);

		gl.deleteFramebuffer(framebuffer);

		// Create a 2D canvas to store the result 
		var canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = height;
		var context = canvas.getContext('2d');

		// Copy the pixels to a 2D canvas
		var imageData = context.createImageData(width, height);
		imageData.data.set(data);
		context.putImageData(imageData, 0, 0);

		
		return { canv: canvas, cont: context, dataImg: data};
	},
	RendertoTextureProjection: function (gl, quad, shader, windowswidth, windowsheight, blurTexture, projTexture, projMat, orthoMatrix, uViewMatrix, uModelMatrix, shaderTextureFS, x, y) {

		gl.viewport(0, 0, this.textureSize[0], this.textureSize[1]);
		//gl.viewport(0, 0, windowswidth, windowsheight);
		//Bind framebuffer
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);

		gl.disable(gl.DEPTH_TEST);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

		//Set render texture
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);


		//Set texture to display
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, projTexture);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, this.textureFlatten);
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, this.ImgageBrush);
		shader.bind(gl);

		gl.activeTexture(gl.TEXTURE0);

		enableAttributes(gl, shader, ["aVertexPos", "aNormalPosition", "aTexturePosition"]);

		//Set uniforms
		gl.uniformMatrix4fv(shader.getUniformLoc("uPMatrix"), false, new Float32Array(orthoMatrix.flatten()));
		var uViewMatrix = Matrix.I(4);
		gl.uniformMatrix4fv(shader.getUniformLoc("uViewMatrix"), false, new Float32Array(uViewMatrix.flatten()));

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
		gl.uniformMatrix4fv(shader.getUniformLoc("uModelMatrix"), false, new Float32Array(uModelMatrix.flatten()));

		var projtext = makeLookAt(1.0, 1.0, 10.0,0.0,0.0, 0.0, 0.0, 1.0, 0.0);
		var trans2 = Matrix.glTranslate($V([x , y , 0.0]));
		projtext = trans2.x(trans2);
		gl.uniformMatrix4fv(shader.getUniformLoc("u_textureMatrix"), false, new Float32Array(projtext.flatten()));

		gl.uniform1i(shader.getUniformLoc("light"), menuText.light);
		gl.uniform1i(shader.getUniformLoc("textureEnable"), menuText.texture);
		gl.uniform1i(shader.getUniformLoc("tex"), 0);
		gl.uniform1i(shader.getUniformLoc("u_projectedTexture"), 2);



		//gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		//gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);

		//Draw the object wireframe or not
		//gl.enable(gl.POLYGON_OFFSET_FILL);
		//gl.polygonOffset(1, 1);
		
			this.draw(gl, shader.getAttLoc("aVertexPos"), shader.getAttLoc("aNormalPosition"), shader.getAttLoc("aTexturePosition"));

		//gl.disable(gl.POLYGON_OFFSET_FILL);
		disableAttributes(gl, shader, ["aVertexPos", "aNormalPosition", "aTexturePosition"]);




		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.disable(gl.BLEND);
		gl.enable(gl.DEPTH_TEST);
		//Bind default framebuffer
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		this.createImageFromTexture(gl, this.texture, this.textureSize[0], this.textureSize[1]);
		gl.viewport(0, 0, windowswidth, windowsheight);


	},
	RendertoTexture2: function(gl, quad, shader, windowswidth, windowsheight, x, y, blurTexture){
		gl.viewport(0, 0, this.textureSize[0], this.textureSize[1]);

		

		//Bind framebuffer
    	gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);

    	gl.disable(gl.DEPTH_TEST);

    	//Set render texture
    	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);


  		//Set texture to display
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, blurTexture.texture);

	    gl.enable(gl.BLEND);
	    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);


	    shader.bind(gl);

	    gl.enableVertexAttribArray(shader.getAttLoc("aVertexPos"));
	    gl.enableVertexAttribArray(shader.getAttLoc("aTexturePosition"));

	    //Draw the quad to paint the texture
		var orthoMatrix = makeOrtho(0.0, this.textureSize[0], 0.0, this.textureSize[1], -1.0, 1.0);

	    var trans = Matrix.glTranslate($V([-0.5, -0.5, 0.0]));
	    var scale = Matrix.glScale($V([this.textureSize[0] * 0.05, this.textureSize[1] * 0.05, 1.0]));
	    uModel = Matrix.glTranslate($V([x * this.textureSize[0], y * this.textureSize[1], 0.0])).x(scale.x(trans));
	    gl.uniformMatrix4fv(shader.getUniformLoc("uModel"), false, new Float32Array(uModel.flatten()));			//Model Matrix
	    gl.uniformMatrix4fv(shader.getUniformLoc("uPMatrix"), false, new Float32Array(orthoMatrix.flatten()));  //Projection Matrix
	    gl.uniform1i(shader.getUniformLoc("tex"), 0);
	    var color = hexToRgb(blurTexture.brushColor);
	    gl.uniform3f(shader.getUniformLoc("color"), color.r/255, color.g/255, color.b/255);

	    quad.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));

	    gl.disableVertexAttribArray(shader.getAttLoc("aVertexPos"));
	    gl.disableVertexAttribArray(shader.getAttLoc("aTexturePosition"));


	    gl.disable(gl.BLEND);
	    gl.enable(gl.DEPTH_TEST);
    	//Bind default framebuffer
    	gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    	gl.viewport(0, 0, windowswidth, windowsheight);
    },
	
	RendertoTexture3: function(gl, cluster, obj, shader, windowswidth, windowsheight, x, y, blurTexture){
		gl.viewport(0, 0, this.textureSize[0], this.textureSize[1]);
		
		

		//Bind framebuffer
    	gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);
		gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    	gl.disable(gl.DEPTH_TEST);

    	//Set render texture
    	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);
		
		
		gl.bindRenderbuffer(gl.RENDERBUFFER, this.sbo);
		gl.renderbufferStorage(gl.RENDERBUFFER, gl.STENCIL_INDEX8, this.texsize, this.texsize);

		gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.STENCIL_ATTACHMENT, gl.RENDERBUFFER, this.sbo);
		gl.clear(gl.STENCIL_BUFFER_BIT);	

  		
	    shader.bind(gl);

	    gl.enableVertexAttribArray(shader.getAttLoc("aVertexPos"));
	    gl.enableVertexAttribArray(shader.getAttLoc("aTexturePosition"));

	    //Draw the cluster to paint the texture
		var orthoMatrix = makeOrtho(0.0, this.textureSize[0], 0.0, this.textureSize[1], -1.0, 1.0);

	    var trans = Matrix.glTranslate($V([-0.5, -0.5, 0.0]));
	    var scale = Matrix.glScale($V([this.textureSize[0] * 0.05, this.textureSize[1] * 0.05, 1.0]));
	    uModel = Matrix.glTranslate($V([x * this.textureSize[0], y * this.textureSize[1], 0.0])).x(scale.x(trans));
	    gl.uniformMatrix4fv(shader.getUniformLoc("uModel"), false, new Float32Array(uModel.flatten()));			//Model Matrix
	    gl.uniformMatrix4fv(shader.getUniformLoc("uPMatrix"), false, new Float32Array(orthoMatrix.flatten()));  //Projection Matrix
	    gl.uniform1i(shader.getUniformLoc("tex"), 0);
	    var color = hexToRgb(blurTexture.brushColor);
	    gl.uniform3f(shader.getUniformLoc("color"), color.r/255, color.g/255, color.b/255);

		gl.uniform2f(shader.getUniformLoc("offset"), 0, 0);
		cluster.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));
//		obj.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LESS);
		
		gl.enable(gl.STENCIL_TEST);
		gl.depthMask(true);
		gl.uniform3f(shader.getUniformLoc("color"), 1,1,0);
		gl.colorMask(false, false, false, false);
        
		
		
		gl.stencilFunc(gl.ALWAYS, 1, 0x8F); // Set any stencil to 1
		gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
		gl.stencilMask(0xFF); // Write to stencil buffer
		obj.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));
		
		gl.stencilFunc(gl.NOTEQUAL, 1, 0x8F);
		gl.stencilMask(0x00); // отключить запись в трафаретный буфер
		//gl.disable(gl.DEPTH_TEST);
		
		gl.depthMask(false);
		gl.colorMask(true, true, true, true);
		gl.uniform3f(shader.getUniformLoc("color"), color.r/255, color.g/255, color.b/255);
		gl.stencilFunc(gl.NOTEQUAL, 1, 0x7F);
		var dtx=1.5/this.textureSize[0];
		var dty=1.5/this.textureSize[1];
		//gl.uniform3f(shader.getUniformLoc("color"), 0,1,1);
		gl.uniform2f(shader.getUniformLoc("offset"), -dtx, -dty);
		cluster.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));
		gl.uniform2f(shader.getUniformLoc("offset"), dtx, -dty);
		cluster.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));
		gl.uniform2f(shader.getUniformLoc("offset"), -dtx, dty);
		cluster.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));
		gl.uniform2f(shader.getUniformLoc("offset"), dtx, dty);
		cluster.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));
		
		
		gl.uniform2f(shader.getUniformLoc("offset"), -dtx, 0);
		cluster.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));
		gl.uniform2f(shader.getUniformLoc("offset"), dtx, 0);
		cluster.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));
		gl.uniform2f(shader.getUniformLoc("offset"), 0, -dty);
		cluster.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));
		gl.uniform2f(shader.getUniformLoc("offset"), 0, dty);
		cluster.draw(gl, shader.getAttLoc("aVertexPos"), -1, shader.getAttLoc("aTexturePosition"));
		
		
		
		gl.stencilMask(0xFF);
		gl.depthMask(true);
		gl.enable(gl.DEPTH_TEST);
		gl.disable(gl.STENCIL_TEST);

	    gl.disableVertexAttribArray(shader.getAttLoc("aVertexPos"));
	    gl.disableVertexAttribArray(shader.getAttLoc("aTexturePosition"));


	    gl.disable(gl.BLEND);
	    gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);            // Near things obscure far things
		
		//gl.readBuffer(gl.COLOR_ATTACHMENT0);
		//gl.readPixels(0,0, OBJobject.texsize, OBJobject.texsize, gl.RGBA, gl.UNSIGNED_BYTE, historyTextureBuffer);
		
    	//Bind default framebuffer
    	gl.bindFramebuffer(gl.FRAMEBUFFER, null);



    	gl.viewport(0, 0, windowswidth, windowsheight);
		
		/////////////////////////////////////////////////
		  	gl.clearColor(0.0,0.0,0.0,0.0);
			return;
  	/*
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
	}*/
	
    },
};


