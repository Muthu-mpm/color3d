function parseSTL(data){
	
	  var indices = [];
	  var vertices = [];
	  var normals = [];
	  var uvs = [];
	  var fixedIndices = [];
	  var fixedVertices = [];
	  var fixedNormals = [];
	  var fixedUvs = [];
	  var hasOwnTexCoords = false;  
	  var hasOwnNormals = true;  
	  
	 var parseStlString = function(stl) {
		  function trim (str) {
                str = str.replace(/^\s+/, '');
                for (var i = str.length - 1; i >= 0; i--) {
                    if (/\S/.test(str.charAt(i))) {
                        str = str.substring(0, i + 1);
                        break;
                    }
                }
                return str;
            }
			
		//stl = String.fromCharCode.apply(null, new Uint8Array(stl));
		stl = new TextDecoder("utf-8").decode(stl);
		var state = '';
		var lines = stl.split('\n');
		var name, parts, line, normal, done, vertices = [];
		var vCount = 0;
		stl = null;

		for (var len = lines.length, i = 0; i < len; i++) {
			if (done) {
				break;
			}
			line = trim(lines[i]);
			parts = line.replace(/\s{2,}/g, ' ').split(' ');
			switch (state) {
				case '':
					if (parts[0] !== 'solid') {
						console.error(line);
						console.error('Invalid state "' + parts[0] + '", should be "solid"');
						return;
					} else {
						name = parts[1];
						state = 'solid';
					}
					break;
				case 'solid':
					if (parts[0] !== 'facet' || parts[1] !== 'normal') {
						console.error(line);
						console.error('Invalid state "' + parts[0] + '", should be "facet normal"');
						return;
					} else {
						normal = [
							parseFloat(parts[2]), 
							parseFloat(parts[3]), 
							parseFloat(parts[4])
						];
						state = 'facet normal';
					}
					break;
				case 'facet normal':
					if (parts[0] !== 'outer' || parts[1] !== 'loop') {
						console.error(line);
						console.error('Invalid state "' + parts[0] + '", should be "outer loop"');
						return;
					} else {
						state = 'vertex';
					}
					break;
				case 'vertex': 
					if (parts[0] === 'vertex') {
						fixedVertices.push(parseFloat(parts[1]));
						fixedVertices.push(parseFloat(parts[2]));
						fixedVertices.push(parseFloat(parts[3]));
					} else if (parts[0] === 'endloop') {
						fixedIndices.push(vCount*3);
						fixedIndices.push(vCount*3+1);
						fixedIndices.push(vCount*3+2);
						
						fixedNormals.push(normal[0]);
						fixedNormals.push(normal[1]);
						fixedNormals.push(normal[2]);
						fixedNormals.push(normal[0]);
						fixedNormals.push(normal[1]);
						fixedNormals.push(normal[2]);
						fixedNormals.push(normal[0]);
						fixedNormals.push(normal[1]);
						fixedNormals.push(normal[2]);
						
						vCount++;
						state = 'endloop';
					} else {
						console.error(line);
						console.error('Invalid state "' + parts[0] + '", should be "vertex" or "endloop"');
						return;
					}
					break;
				case 'endloop':
					if (parts[0] !== 'endfacet') {
						console.error(line);
						console.error('Invalid state "' + parts[0] + '", should be "endfacet"');
						return;
					} else {
						state = 'endfacet';
					}
					break;
				case 'endfacet':
					if (parts[0] === 'endsolid') {
						done = true;
					} else if (parts[0] === 'facet' && parts[1] === 'normal') {
						normal = [
							parseFloat(parts[2]), 
							parseFloat(parts[3]), 
							parseFloat(parts[4])
						];
						if (vCount % 1000 === 0) {
							console.log(normal);
						}
						state = 'facet normal';
					} else {
						console.error(line);
						console.error('Invalid state "' + parts[0] + '", should be "endsolid" or "facet normal"');
						return;
					}
					break;
				default:
					console.error('Invalid state "' + state + '"');
					break;
			}
		}
	};
	// "stl" represents a raw STL binary read from HTTP response data
	var parseStlBinary = function(stl) {
	  
	  
	  // create three.js geometry object, discussed later
	  //var geo = new THREE.Geometry();

	  // The stl binary is read into a DataView for processing
		var dv = new DataView(stl, 80); // 80 == unused header
		var isLittleEndian = true;

		// Read a 32 bit unsigned integer
		var triangles = dv.getUint32(0, isLittleEndian);
		if(triangles*50+4!=dv.byteLength){
			return false;
		}
		

		var offset = 4;
		for (var i = 0; i < triangles; i++) {
			// Get the normal for this triangle by reading 3 32 but floats
			fixedNormals.push(dv.getFloat32(offset, isLittleEndian));
			fixedNormals.push(dv.getFloat32(offset+4, isLittleEndian));
			fixedNormals.push(dv.getFloat32(offset+8, isLittleEndian));
			fixedNormals.push(dv.getFloat32(offset, isLittleEndian));
			fixedNormals.push(dv.getFloat32(offset+4, isLittleEndian));
			fixedNormals.push(dv.getFloat32(offset+8, isLittleEndian));
			fixedNormals.push(dv.getFloat32(offset, isLittleEndian));
			fixedNormals.push(dv.getFloat32(offset+4, isLittleEndian));
			fixedNormals.push(dv.getFloat32(offset+8, isLittleEndian));

			offset += 12;

			// Get all 3 vertices for this triangle, each represented
			// by 3 32 bit floats.
			for (var j = 0; j < 3; j++) {
				fixedVertices.push(dv.getFloat32(offset, isLittleEndian));
				fixedVertices.push(dv.getFloat32(offset+4, isLittleEndian));
				fixedVertices.push(dv.getFloat32(offset+8, isLittleEndian));

				offset += 12
			}

			// there's also a Uint16 "attribute byte count" that we
			// don't need, it should always be zero.
			offset += 2;

			// Create a new face for from the vertices and the normal
			fixedIndices.push(i*3);
			fixedIndices.push(i*3+1);
			fixedIndices.push(i*3+2);
		}
		return true;
	};


	parseStlBinary(data)||parseStlString(data);

//Normals!!!
  var vertexLineNormal = [];
  var indexLineNormal = [];
  for(var i = 0, j = 0; i< fixedVertices.length; i+=3){
	//First point
	vertexLineNormal.push(fixedVertices[i]);           
	vertexLineNormal.push(fixedVertices[i+1]);         
	vertexLineNormal.push(fixedVertices[i+2]);         

	//End point
	vertexLineNormal.push(fixedVertices[i] + fixedNormals[i] * 0.05);
	vertexLineNormal.push(fixedVertices[i+1] + fixedNormals[i+1] * 0.05);
	vertexLineNormal.push(fixedVertices[i+2] + fixedNormals[i+2] * 0.05);

	//indexes
	indexLineNormal.push(j); ++j;
	indexLineNormal.push(j); ++j;
  }

  var LinesArray = [];
	//Wireframe
	for(var i =0; i< fixedIndices.length; i = i+ 3){
	  LinesArray.push(fixedIndices[i]);
	  LinesArray.push(fixedIndices[i+1]);

	  LinesArray.push(fixedIndices[i+1]);
	  LinesArray.push(fixedIndices[i+2]);

	  LinesArray.push(fixedIndices[i]);
	  LinesArray.push(fixedIndices[i+2]);
	};


	//Vertex array!!!
	var VertexArray = [];
	for(var i =0; i< fixedIndices.length; i+=3){
	  VertexArray.push(fixedIndices[i]);
	  VertexArray.push(fixedIndices[i+1]);
	  VertexArray.push(fixedIndices[i+2]);
	}
	
	
	var bb = aabb(fixedVertices);
	  return {  vertexPositionData: fixedVertices, 
		  normalData: fixedNormals, 
		  textureCoordData: fixedUvs, 
		  vertexLineNormal: vertexLineNormal, 
		  indexData: fixedIndices, 
		  LinesArray: LinesArray, 
		  VertexArray: VertexArray, 
		  indexLineNormal: indexLineNormal,
		  hasOwnNormals: hasOwnNormals,
		  hasOwnTexCoords: hasOwnTexCoords,
		  boundingBox: bb
		  
	  }; 
}