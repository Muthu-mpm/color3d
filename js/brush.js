//Copyright© SimplyColor3D 2018 

brushTexture = function(gl){	
	this.texture = gl.createTexture();
	this.brushColor = "#ff00ff";
	this.red = "255";
	this.green = "0";
	this.blue = "255";
	this.intensity = 1.0;
	this.size = 33; // by rix
	this.prevSize = 0; // by rix
}



//function to create an OpenGl texture for a brush

brushTexture.prototype = {

    constructor: brushTexture,

    loadFromImage: function(gl)
	{

		// by rix
		if (this.texture != null)
			gl.deleteTexture(this.texture);
		this.texture = gl.createTexture();
    	var s = this.size;
		this.prevSize = s;

    	var Image = new Uint8Array(s * s * 4);

    	var Index;
	    var BrushSizeHalf = (s-1.0)*0.5;
	    for (var i=0; i<s; ++i)
	    {
	        for (var j=0; j<s; ++j)
	        {
	            Index = (i + j * s) * 4;
				// by rix
				var inten = ( (i-BrushSizeHalf)*(i-BrushSizeHalf) + (j-BrushSizeHalf)*(j-BrushSizeHalf)  <= BrushSizeHalf*BrushSizeHalf) ? 255:0;
				Image[Index + 0] = Image[Index + 1] = Image[Index + 2] = Image[Index + 3] = inten;
	        }
	    }





		// Bind the texture the target (TEXTURE_2D) of the active texture unit.
		gl.bindTexture(gl.TEXTURE_2D, this.texture);
		
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, s, s, 0, gl.RGBA, gl.UNSIGNED_BYTE, Image);

		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

		gl.bindTexture(gl.TEXTURE_2D, null);
	},
	
	isNumeric: function(n) 	
	{
		return !isNaN(parseFloat(n)) && isFinite(n);
	},
	
	updateColor: function()
	{
		if (this.blue < 0 || !this.isNumeric(this.blue))
			this.blue = 0;
		else if (this.blue > 255)
			this.blue = 255;
		
		if (this.green < 0 ||  !this.isNumeric(this.green))
			this.green = 0;
		else if (this.green > 255)
			this.green = 255;

		if (this.red < 0 ||  !this.isNumeric(this.red))
			this.red = 0;
		else if (this.red > 255)
			this.red = 255;
		
		
	    var rgb = this.blue | (this.green << 8) | (this.red << 16);
        this.brushColor = '#' + (0x1000000 + rgb).toString(16).slice(1);
	},
	
	colorToRBG: function()
	{
	   var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(this.brushColor);
	   if (result)
	   {
		   this.red = parseInt(result[1], 16);
		   this.green = parseInt(result[2], 16);
   		   this.blue = parseInt(result[3], 16);
	   }
	}
};


