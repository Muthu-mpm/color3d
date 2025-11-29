//Copyright© SimplyColor3D 2018 
//>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>> MENU
// var color_picker_url = '/wp-content/themes/storefront-child/color-picker.cur';
var color_picker_url = './color-picker.cur';
var FizzyText = function() {
  this.speed = 0.8;
  this.vertex = false;
  this.normal = false;
  this.wireframe = false;
  this.texture = true;
  this.TexturedView = false;
  this.light = false;
  this.flattenObject = true;
  this.controlClickToPaint = false;
  this.fillMode = settings.DefaultFillMode;
  this.fillAngle = settings.DefaultFillAngle;
  this.fillShowEdges = true;
  this.emailString = "username@servername.com";
  this.settingsFilename = "none.ini";
  this.settingsData = null;
  this.ctrlShiftCounter = 0;
	this.ImageBrush = false;
	this.texturemergedraw = false;
  //this.loadSettings = "none";
	this.DrawTexture = function () {
		//this.ImageBrush = !this.ImageBrush;
		if (this.ImageBrush) {
			document.getElementById("openTextureBrush").click();  //Fake function to do a click on input
        }
	}
  this.reset = function () 
  {
	var res = confirm( "Reseting the texture to default cannot be undone. Do you wish to proceed?" );
	if ( res == true ) {
		OBJobject.loadTexture(gl);
	}
  };
  
  this.saveTexture = function () 
  {
    OBJobject.saveTexture(gl);
  };
  
  this.load = function() 
  {
    document.getElementById("openOBJ").click(); //Fake function to do a click on input
  };
  
  this.exportToSimplyColor3D = function()  
  {
    OBJobject.exportROV(gl);
  };
  
  this.loadSettings = function() 
  {
	  //this.settingsData = null;
      document.getElementById("openSettings").click(); //Fake function to do a click on open settings hidden button
	  //alert("loading new filename...");
	  //this.settingsFilenameController.setValue("new filename");
  };

  this.isValidEmail = function(email)
  {
	var re = /^(([^<>()[\]\\.,;:\s@\"]+(\.[^<>()[\]\\.,;:\s@\"]+)*)|(\".+\"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
	return re.test(email);
  };
  
  this.slice = function() 
  {
	if (this.emailString == "username@servername.com" || this.isValidEmail(this.emailString) == false)
	{
		alert("Please, set a valid e-mail address before calling slice");
		return;
	}
	if (this.settingsFilename == "none.ini" || this.settingsFilename == "")
	{
		alert("Please, set a valid settings filename before calling slice");
		return;
	}
	  
	var zip = new JSZip();
	if (zip == null)
	{
		alert("Error creating zipe file object");
		return false;
	}
	var data = OBJobject.objToString();
	if (data == null)
	{
		zip = null;
		alert("No mesh in memory!");
		return false;
	}
	var pixels = OBJobject.getTextureBytes(gl);
	if (pixels ==  null)
	{
		zip = null;
		data = null;
		alert("Cannot get pixels of texture memory!");
		return false;
	}

	  zip.file("SimplyColor3D_PaintedModel.obj", data);
	zip.file("SimplyColor3D_PaintedModel.png", OBJobject.pixelsToPNG(pixels), {binary:true}/*, {base64: true}*/);
	zip.file("email.txt", this.emailString);
	zip.file("settings.ini", this.settingsData);
	//zip.file()
	//var img = zip.folder("images");
	//img.file("smile.gif", imgData, {base64: true});
	//zip.generateAsync({type:"uint8array", compression: "DEFLATE", compressionOptions: {level: 9}}).then
	//zip.generateAsync({type:"blob", compression: "DEFLATE", compressionOptions: {level: 9}}).then
	zip.generateAsync({type:"blob", compression: "DEFLATE", compressionOptions: {level: 9}}).then
	(
		function(content) 
		{
			alert("Press click to send zip file to the server...");
			//alert("zip file ready to be sent to web server...but, we are going to save it into local file by now!. Click ok!");
			//saveAs(content, "SimplyColor3D_PaintedModel.zip");
			/*
			$.ajax( {
				type: "POST",
				url:"http://localhost:59926/WebService1.asmx",
				data: content,
				contentType: false,
				processData: false,
				crossDomain: true,
				async: false,
				success: function(data)
				{
					var value = data.d;
					if(value.UserID != 0)
					{
						alert.html('success');
					}
					else
					{
						alert.html('error1');
					}
				},
				error: function (e) 
				{
						alert.html('error2');
				}
			});  */
			var xhr = new XMLHttpRequest();
			//xhr.withCredentials = true;

			//xhr.open('POST', 'http://localhost:49572/Service1/SaveZip'); //DSC Local system
			//xhr.open('POST', 'http://50.31.20.17/Service1.svc/SaveZip'); //SoftSys
			//xhr.open('POST', 'http://167.99.117.205/Service1.svc/SaveZip'); //DigitalOcean //works
			//xhr.open('POST', 'http://slice.bigbrain3d.com/Service1.svc/SaveZip'); //DigitalOcean //works until cloudflare forces https
			xhr.open('POST', settings.SaveZip); //cloudflare cert 
			
			//xhr.setRequestHeader('Content-Type','application/zip');
 			//xhr.setRequestHeader('Content-Type', 'application/octet-stream'); 
 			//xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded'); 
 			//xhr.setRequestHeader('Content-Type', 'multipart/form-data'); 
			
			xhr.overrideMimeType("application/octet-stream");
			
			xhr.onload = function() 
			{
				// Do whatever with response
				
				
				//var titleMatch = new Regex("<SaveZIPResult>(.*?)</SaveZIPResult>", 
				//	RegexOptions.IgnoreCase | RegexOptions.SingleLine).Match(xhr.responseText); 
				
				var result = null;
				if (xhr.responseText == null || xhr.responseText == "")
					alert("Error in server response...slicer server might be down!");
				else
				{
					xhr.responseText.match(/<SaveZIPResult>(.*?)<\/SaveZIPResult>/g).map(function(val)
					{
						result = val.replace(/<\/?SaveZIPResult>/g,'');
					});
					if (result == "true")
						alert("Object has been saved on the server");
					else
						alert("Error saving object: \nServer said:\n" +  xhr.responseText);
				}
			}
			xhr.onerror = function() 
			{
				// Do whatever with response
				alert("Error; operation was not completed:\n" + xhr.responseText);
			}
			xhr.send(content);
			//xhr.send(5,6);
			//content.type = 'application/binary-x';
			//xhr.send(new Blob(content, {type: 'multipart/form-data'}));
			//xhr.send(new Blob(content, {type: 'plain/text'}));
			//xhr.send(new Blob(content, {type: 'application/x-www-form-urlencoded'}));
		}
	);			  
 
	  
		  
  };
  
  this.save = function() 
  {
    OBJobject.saveOBJ();
    //document.getElementById("saveOBJ").click(); //Fake function to do a click on input
/*	
		var link = document.createElement('a');
		link.href = canvas.toDataURL();
		link.download = "pollo" + ".png";

		// create a mouse event
		var event = new MouseEvent('click');

		// dispatching it will open a save as dialog in FF
		link.dispatchEvent(event);		
	*/
	
    //document.getElementById("saveOBJ").click(); //Fake function to do a click on input
	//window.open('data:text/obj;charset=utf-8, output.obj');
	//var text = " hello" ;	
	//var filename = "c:/temp/example.txt";
	//var blob = new Blob([text], {type: "text/plain;charset=utf-8"});
	//saveAs(blob, filename); 

 };
  this.loadTexture = function()
  {
    document.getElementById("openTexture").click();  //Fake function to do a click on input
	historyStore();
  };
  
  this.paintAll = function()
  {
	//alert("Are you sure that you want to paint the entire model\nwith the current brush color? This action cannot be undone.");
	/*
	Ext.Msg.show({
		   title:'Paint All with brush color?',
		   msg: 'Are you sure that you want to paint the entire model\nwith the current brush color? This action cannot be undone!',
		   buttons: Ext.Msg.YESNOCANCEL,
		   fn: processResult,
		   animEl: 'elId'
		});*/
		
	var res = confirm("Are you sure that you want to paint the entire model\nwith the current brush color? This action cannot be undone!");
	if (res == true)
	{
		OBJobject.clearTexture(gl);
	}
		
  }
  
   this.Legend = function() 
   {
		alert("Color: Left button mouse\nRotate: Right button mouse\nMove: Ctrl + right button mouse\nZoom: Mouse wheel\nColor Pick: Shift + left button mouse\nUndo/Redo: Ctrl+Z/Ctrl+Y\nOpen Model3D Menu: M or 1\nOpen Brush Menu: B or 2\nOpen Fill Menu: F or 3\nOpen Help Menu: I or 4");
   };
};


function hexToRgb(hex) {
    var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : null;
}


var menuText = new FizzyText();
var sizeSlider = null;

var glbl_v;

function createMenu() {
	var gui = new dat.GUI();
	
	var menusArray = [];
	
	function closeMenusExcept( cMenu = null, sMenu = null, sOpen = false ) {
		menusArray.forEach(function ( menu, i ) {
			if ( menu === cMenu ) {
				menu.domElement.hidden = false;
				menu.open();
			} else if ( menu === sMenu ) {
				menu.domElement.hidden = false;
				if ( sOpen ) menu.open();
			} else {
				menu.domElement.hidden = true;
				menu.close();
			}
		});		
	}
	
	let actionBtns = {
		showAdvance: false,
		model3d: function() {
			if (f2.__ul.classList.contains('closed')) {
				menuText.ImageBrush = false;
				closeMenusExcept( f2 );
			} else {
				closeMenusExcept();
			}
		},
		brush: function() {
			if ( f3.__ul.classList.contains( 'closed' ) ) {
				menuText.fillMode = false;
				menuText.ImageBrush = false;
				closeMenusExcept( f3, f6, true );
			} else {
				closeMenusExcept();
			}
		},	
		brushimg: function () {
			if (f7.__ul.classList.contains('closed')) {
				menuText.ImageBrush = true;
				menuText.fillMode = false;
				closeMenusExcept(f7, true);
			} else {
				closeMenusExcept();
			}
		},
		fill: function() {
			if ( f4.__ul.classList.contains( 'closed' ) ) {
				menuText.fillMode = true;
				menuText.ImageBrush = false;
				closeMenusExcept( f4, f6, true );
			} else {
				closeMenusExcept();
			}
		},
		Imgbrush: function () {
			if (f3.__ul.classList.contains('closed')) {
				
				closeMenusExcept(f3, f6, true);
			} else {
				closeMenusExcept();
			}
		},
		help: function() {
			if (f5.__ul.classList.contains('closed')) {
				menuText.ImageBrush = false;
				if ( actionBtns.showAdvance ) {
					closeMenusExcept( f5, f1 );
				} else {
					closeMenusExcept( f5 );
				}
			} else {
				closeMenusExcept();
			}
		}
	};
	
	var fA = gui.addFolder( 'Action Buttons' );
	fA.domElement.classList.add( 'action-btns' );
	
	var model3dBtn = fA.add( actionBtns, 'model3d' ).name( '3D Model' ).title( 'Model 3D' ).onChange(function( e ) {
		var cBtn = document.querySelector( '.action-btns .cr.function.active-btn' );
		if ( cBtn && cBtn !== this.domElement.parentElement.parentElement ) cBtn.classList.remove( 'active-btn' );
		this.domElement.parentElement.parentElement.classList.toggle( 'active-btn' );
	});
	window.model3dBtn = model3dBtn;
	var model3dBtnStyle = model3dBtn.domElement.previousSibling.style;
	model3dBtnStyle.backgroundImage = 'url(icons/3d-model.png)';

	var brushBtnimg = fA.add(actionBtns, 'brushimg').name('Brushimg').title('Brushimg').onChange(function (e) {
		var cBtn = document.querySelector('.action-btns .cr.function.active-btn');
		if (cBtn && cBtn !== this.domElement.parentElement.parentElement) cBtn.classList.remove('active-btn');
		this.domElement.parentElement.parentElement.classList.toggle('active-btn');
	});
	window.brushBtnimg = brushBtnimg;
	var brushBtnStyle1 = brushBtnimg.domElement.previousSibling.style;
	brushBtnStyle1.backgroundImage = 'url(icons/paint-brush.png)';

	var brushBtn = fA.add( actionBtns, 'brush' ).name( 'Brush' ).title( 'Brush' ).onChange(function( e ) {
		var cBtn = document.querySelector( '.action-btns .cr.function.active-btn' );
		if ( cBtn && cBtn !== this.domElement.parentElement.parentElement ) cBtn.classList.remove( 'active-btn' );
		this.domElement.parentElement.parentElement.classList.toggle( 'active-btn' );
	});
	window.brushBtn = brushBtn;
	var brushBtnStyle = brushBtn.domElement.previousSibling.style;
	brushBtnStyle.backgroundImage = 'url(icons/paint-brush.png)';

	var fillBtn = fA.add( actionBtns, 'fill' ).name( 'Fill' ).title( 'Fill' ).onChange(function( e ) {
		var cBtn = document.querySelector( '.action-btns .cr.function.active-btn' );
		if ( cBtn && cBtn !== this.domElement.parentElement.parentElement ) cBtn.classList.remove( 'active-btn' );
		this.domElement.parentElement.parentElement.classList.toggle( 'active-btn' );
	});
	window.fillBtn = fillBtn;
	var fillBtnStyle = fillBtn.domElement.previousSibling.style;
	fillBtnStyle.backgroundImage = 'url(icons/fill-bucket.png)';
	
	var helpBtn = fA.add( actionBtns, 'help' ).name( 'Help' ).title( 'Help' ).onChange(function( e ) {
		var cBtn = document.querySelector( '.action-btns .cr.function.active-btn' );
		if ( cBtn && cBtn !== this.domElement.parentElement.parentElement ) cBtn.classList.remove( 'active-btn' );
		this.domElement.parentElement.parentElement.classList.toggle( 'active-btn' );
	});
	window.helpBtn = helpBtn;
	var helpBtnStyle = helpBtn.domElement.previousSibling.style;
	helpBtnStyle.backgroundImage = 'url(icons/help.png)';
	
	fA.open();


	var f2 = gui.addFolder('3D Model');
	f2.domElement.classList.add( 'model3d' );
	f2.add(menuText, 'load').name('Load 3D model');
	f2.add(menuText, 'loadTexture').name('Load Texture');
	f2.add(menuText, 'save').name('Save 3D model');
	f2.add(menuText, 'saveTexture').name('Save Texture');
	f2.add(menuText, 'exportToSimplyColor3D').name('Export to zip');
	f2.domElement.hidden = true;
	menusArray.push( f2 );
	

	
	var f6 = gui.addFolder('Color');
	var brushControl = f6.addColor(Brush, 'brushColor').name('Color');
	window.brushColorControl = brushControl;
	brushControl.onChange(function(value) {
			Brush.colorToRBG();
			
			bRed.setValue( Brush.red );
			bGreen.setValue( Brush.green );
			bBlue.setValue( Brush.blue );
	});
	
	var bRed = f6.add(Brush, 'red').name( 'Red' ).listen().onFinishChange(function(value) {
			Brush.updateColor();
			
			brushControl.setValue( Brush.brushColor );
	});
	bRed.domElement.parentElement.parentElement.style.borderLeftColor = 'red';
	var bGreen = f6.add(Brush, 'green').name( 'Green' ).listen().onFinishChange(function(value) {
			Brush.updateColor();
			
			brushControl.setValue( Brush.brushColor );
	});
	bGreen.domElement.parentElement.parentElement.style.borderLeftColor = 'green';
	var bBlue = f6.add(Brush, 'blue').name( 'Blue' ).listen().onFinishChange(function(value) {
			Brush.updateColor();
			
			brushControl.setValue( Brush.brushColor );
	});


	//f6.add(menuText, 'exportToSimplyColor3D').name('Export to zip');
	bBlue.domElement.parentElement.parentElement.style.borderLeftColor = 'blue';

	f6.domElement.hidden = true;
	menusArray.push( f6 );
	
	
	var f4 = gui.addFolder('Fill');
	// f4.add(menuText, 'fillMode').name('Fill mode');
	f4.add(menuText, 'fillAngle').name('Fill Angle').min(1.0).max(25.0).step(0.1).onFinishChange(function(value)
	{
		OBJobject.calculateClusters(value);
	});
	f4.add(menuText, 'fillShowEdges').name('Fill Show Edges');
	f4.domElement.hidden = true;
	menusArray.push( f4 );
	

	var f3 = gui.addFolder('Brush');
	//f3.add(Brush, 'intensity').name('Brush Intensity').min(0.0).max(5.0).step(0.1);
	f3.add(Brush, 'size').name('Brush Size').min(10.0).max(200.0).step(1.0);
	f3.add(menuText, 'controlClickToPaint').name('Ctrl + click to paint');
	f3.add(menuText, 'paintAll').name('Paint All');
	f3.domElement.hidden = true;
	menusArray.push( f3 );

	var f7 = gui.addFolder('Stamp');
	f7.add(menuText, 'DrawTexture').name('Load Stamp');
	var stampSize = f7.add(Brush, 'size').name('Size').min(10.0).max(200.0).step(1.0).onFinishChange(function (value) {
		stampSizeChange(value);
	});
	var stampRotation = f7.add(Brush, 'size').name('Rotation').min(0.0).max(360.0).step(1.0).onFinishChange(function (value) {
		stampRotationChange(value);
	});
	var stampvertical = f7.add(Brush, 'size').name('Vertical Move').min(0.0).max(200.0).step(1.0).onFinishChange(function (value) {
		Texturetranslate.x =-1+( value/100);
	});

	var stampHorizontal = f7.add(Brush, 'size').name('horizontal Move').min(0.0).max(200.0).step(1.0).onFinishChange(function (value) {
		Texturetranslate.y = -1 + (value / 100);
	});
	f7.domElement.hidden = true;
	menusArray.push(f7);

	var f1 = gui.addFolder('Advance');
	f1.add(menuText, 'wireframe').name('Wireframe');
	f1.add(menuText, 'light').name('Enable Light');
	f1.add(menuText, 'normal').name('Enable Normal');
	f1.add(menuText, 'texture').name('Enable Texture');
	f1.add(menuText, 'vertex').name('Enable Vertex');
	
	f1.add(menuText, 'TexturedView').name('Texture View');
	f1.add(menuText, 'flattenObject').name('Flatten Object');
	f1.add(menuText, 'reset').name('Reset Texture');
	f1.add(OBJobject, 'texsize').name('Texture Size').min(1024.0).max(4096.0).step(32.0).onChange(function(value)
	{
		console.log("Texture size changed to ", value); 
		// texsize should be attribute on OBJobject...so, it is updated automatically
		OBJobject.loadTexture(gl); 
	});
	f1.add(menuText, 'emailString').name('e-mail').onFinishChange(function(value)
	{
		// validate email
		// var s = menuText.emailString;
		// console.log("validating email");
	});
	f1.domElement.hidden = true;
	menusArray.push( f1 );

	var f5 = gui.addFolder('Help');
	f5.add(menuText, 'Legend');
	var showAdvance = f5.add( actionBtns, 'showAdvance' ).name( 'Show Advance Menu' ).onChange(function( value ) {
		if ( value === true ) {
			f1.domElement.hidden = false;
		} else {
			f1.domElement.hidden = true;
		}
	});
	showAdvance.domElement.parentElement.parentElement.classList.add( 'show-advance' );
	f5.domElement.hidden = true;
	menusArray.push(f5);
	
};



//Function to handle Open OBJ file
function openFile(e){
  if(e.target.files.length > 0){
    var reader = new FileReader();
	OBJobject.extension = e.target.files[0].name.split(".");
	OBJobject.extension = OBJobject.extension[OBJobject.extension.length-1].toLowerCase();
    reader.addEventListener("load", function(event) {
        OBJobject.loadModel(event.target.result);
        document.getElementById("openOBJ").value = null;
      });
	if(OBJobject.extension == "obj"){
		reader.readAsText(e.target.files[0]);
	}
	if(OBJobject.extension == "stl"){
		reader.readAsArrayBuffer(e.target.files[0]);
	}
  }
}

//Function to handle Open Settings file
function openSettings(e){
  if(e.target.files.length > 0){
    var reader = new FileReader();
	menuText.settingsFilenameController.setValue(e.target.files[0].name);
	menuText.settingsData = null;
	
    reader.addEventListener("load", function(event) {
		menuText.settingsData = event.target.result;
		alert("settings data has been loaded into memory!");
        document.getElementById("openSettings").value = null;
      });

    reader.readAsText(e.target.files[0]);
  }
}


//Function to handle Open OBJ file
function saveFile(e){
  alert("save file pressed ");
  if(e.target.files.length > 0){
    //var reader = new FileReader();

    reader.addEventListener("save", function(event) {
        //OBJobject.saveModel(event.target.result);
        //OBJobject.loadTexture(gl);
        //document.getElementById("saveOBJ").value = null;
		alert("save file: " + e.target.files[0]);
      });

    //reader.readAsText(e.target.files[0]);
  }
}


//Function to handle Open Texture file
function openTexture(e){
  if(e.target.files.length > 0){
    var reader = new FileReader();

    reader.addEventListener("load", function(event) {
      imageTexture.src = event.target.result;
      document.getElementById("openTexture").value = null;
    }, false);

     reader.readAsDataURL(e.target.files[0]);
  }
}
function BindRotatedImg(source) {
	let img = new Image();
	img.src = source;// document.getElementById('myimage').src;
	let canvas = document.createElement("canvas");

	// Wait till the image is loaded.
	img.onload = function () {
		rotateImage();
		imageTextureBrush.src= canvas.toDataURL();// event.target.result;
		//saveImage(img.src.replace(/^.*[\\\/]/, ''));
	}
	let rotateImage = () => {
		// Create canvas context.
		let ctx = canvas.getContext("2d");

		// Assign width and height.
		canvas.width = img.width;
		canvas.height = img.height;

		ctx.translate(canvas.width / 2, canvas.height / 2);

		// Rotate the image and draw it on the canvas. 
		// (I am not showing the canvas on the webpage.
		ctx.rotate(Math.PI);
		ctx.drawImage(img, -img.width / 2, -img.height / 2);
	}
}
function openTextureBrush(e) {
	if (e.target.files.length > 0) {
		var reader = new FileReader();

		reader.addEventListener("load", function (event) {
			BindRotatedImg(event.target.result);

			//imageTextureBrush.src = event.target.result;
			document.getElementById("openTextureBrush").value = null;
		}, false);

		reader.readAsDataURL(e.target.files[0]);
	}
}

//>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>> End menu












//>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>MOUSE EVENTS
mousedown = function(event) {
  var box = canvas.getBoundingClientRect();
  var xx = (event.pageX - box.left) * (canvas.width /box.width);
  var yy = (event.pageY - box.top) * (canvas.height /box.height);
  lastx = xx;
  lasty = yy;
    
	if (event.button == 0) {
		prevx = xx;
		prevy = yy;
	  pressed = event.button;
	  if (menuText.ImageBrush) {
		  SnapBounded(xx, yy);
		  if (snapPick > 0.0)
			  return;

      }
		 
	if (menuText.controlClickToPaint == true)
	{
		if (ctrlKey == true) {

			clickToPaint(xx, yy);
        }
			
	}
	else
		clickToPaint(xx,yy);

  } else if (event.button == 1) {
	  document.getElementById("glcanvas").style.cursor = "move";
    pressed = event.button;
  }else if(event.button == 2){
    pressed = event.button;
  }
}

mouseup = function(event) {
  var box = canvas.getBoundingClientRect();
  var xx = (event.pageX - box.left) * (canvas.width /box.width);
  var yy = (event.pageY - box.top) * (canvas.height /box.height);

  if(pressed == 0)
  {	
	  if (snapPick < 0.0 && menuText.ImageBrush)
	  menuText.texturemergedraw = true;
	if(!menuText.fillMode){
		if (menuText.controlClickToPaint == true)
		{
			if (ctrlKey == true)
				clickToPaint(xx,yy);
		}
		else
			clickToPaint(xx,yy);
	}
	  historyStore();
	
  }
  else if(pressed == 1)
  {
	  document.getElementById("glcanvas").style.cursor = "auto";
	  var dx = (xx - lastx);
	  var dy = (yy - lasty);
	  Texturetranslate.x += dx / 100;
	  Texturetranslate.y -= dy / 100;
  }
  else if(pressed == 2)
  {
    //Rotate object using quaternion
    var dx = (xx - lastx);
    var dy = (yy - lasty);
	  if (altKey) {
		  if (ctrlKey == true) {
			  Texturetranslate.x += dx / 100;
			  Texturetranslate.y -= dy / 100;
		  }
		  else if (!(dx == 0 && dy == 0)) {
			  //Calculate angle and rotation axis
			  var angle = Math.sqrt(dx * dx + dy * dy) / 50.0;

			  //Acumulate rotation with quaternion multiplication
			  var vec = new Vector3D(dy, dx, 0.0);
			  Textureq2.setFromAxisAngle(vec, angle);
			  Textureq2.normalize();
			  Texturequaternion = Texturequaternion.multiply(q2, quaternion);
			  Texturequaternion.normalize();
		  }
	  }
	  else {
		  if (ctrlKey == true) {
			  translate.x += dx / 100;
			  translate.y -= dy / 100;
		  }
		  else if (!(dx == 0 && dy == 0)) {
			  //Calculate angle and rotation axis
			  var angle = Math.sqrt(dx * dx + dy * dy) / 50.0;

			  //Acumulate rotation with quaternion multiplication
			  var vec = new Vector3D(dy, dx, 0.0);
			  q2.setFromAxisAngle(vec, angle);
			  q2.normalize();
			  quaternion = quaternion.multiply(q2, quaternion);
			  quaternion.normalize();
		  }
      }
	
  }
  lastx = xx;
  lasty = yy;
    
  pressed = -1;
}

function handleScroll(delta) 
{
	if (altKey) {
		Texturetranslate.z -= delta / 10;
		return;
	}
	translate.z -= delta/10;
}		

onMouseWheel = function(event) 
{
	var delta = 0;
	if (!event) /* For IE. */
		event = canvas.event;
	if (event.wheelDelta) 	/* IE/Opera. */
	{ 
		delta = event.wheelDelta/120;
	} 
	else if (event.detail) 	/** Mozilla case. */
	{ 
		/** In Mozilla, sign of delta is different than in IE.
		* Also, delta is multiple of 3.
		*/
		delta = -event.detail/3;
	}
	/** If delta is nonzero, handle it.
	* Basically, delta is now positive if wheel was scrolled up,
	* and negative, if wheel was scrolled down.
	*/
	if (delta)
		handleScroll(delta);
	/** Prevent default actions caused by mouse wheel.
	* That might be ugly, but we handle scrolls somehow
	* anyway, so don’t bother here..
	*/
	if (event.preventDefault)
		event.preventDefault();
	event.returnValue = false;
}

mousemove = function(event) {

 
  var box = canvas.getBoundingClientRect();
  var xx = (event.pageX - box.left) * (canvas.width /box.width);
  var yy = (event.pageY - box.top) * (canvas.height /box.height);
	//if (altKey)
	//{

	//	return;
 //   }
  drawPickingPass(xx, yy);
  
  if(pressed == 0)
  {
	  if (snapPick > 0.0 && menuText.ImageBrush){
		  var dx = (xx - prevx);
		  var dy = (yy - prevy);
		  if (snapPick == 5.0) {
			  var teta = Math.sqrt(dx * dx + dy * dy) / 2.0;
	
				  //stampRotation += dx / 10;
			  var A = [WindowWidth / 2, WindowHeight / 2];
			  var B = [(WindowWidth / 2) - xx, (WindowHeight / 2)-yy];
			  var C =[WindowWidth / 2, WindowHeight / 2];
			  var D = [(WindowWidth / 2) - prevx, (WindowHeight / 2)- prevy ];

			  var AB_ = [B[0] - A[0], B[1]-A[1]];
			  var CD_ = [D[0] - C[0], D[1] - C[1]];

			  var dotp = (AB_[0] * CD_[0]) + (AB_[1] * CD_[1]);

			  var AB_sqrt = Math.sqrt(AB_[0] * AB_[0] + AB_[1] * AB_[1]);
			  var CD_sqrt = Math.sqrt(CD_[0] * CD_[0] + CD_[1] * CD_[1]);

			  var res = dotp / (AB_sqrt * CD_sqrt);
			  var sdsdf = Math.atan2(B[1] - D[1], B[0] - D[0]);
			  //if ((xx - prevx) > 0 )
				 // ClockWise = true;
			  //else
				 // ClockWise = false;
			  if ((xx - prevx) > 0)
				  ClockWise = true;
			  else
				  ClockWise = false;
			  if (ClockWise)
				  stampRotation -= Math.cosh(res);// RadianstoDegrees(Math.acos( res));// sdsdf;//
			  else 
				  stampRotation += Math.cosh(res);
		  }


		  else {
			  teta = (dx + dy) / 1000.0;
			  stampscale -= teta;
          }
		  prevx = xx;
		  prevy = yy;
      }
	  else//if(!menuText.fillMode)
	  {
		  if (menuText.controlClickToPaint == true) {
			  if (ctrlKey == true)
				  clickToPaint(xx, yy);
		  }
		  else
			  clickToPaint(xx, yy);
	  }
  }
  else if(pressed == 1)
  {
	  var dx = (xx - lastx);
	  var dy = (yy - lasty);
	  Texturetranslate.x -= dx / 100;
	  Texturetranslate.y += dy / 100;
  }
  else if(pressed == 2)
  {
    var dx = (xx - lastx);
    var dy = (yy - lasty);
	  if (altKey) {
		  if (ctrlKey == true) {
			  Texturetranslate.x += dx / 100;
			  Texturetranslate.y -= dy / 100;
		  }
		  else if (!(dx == 0 && dy == 0)) {
			  //Calculate angle and rotation axis
			  var angle = Math.sqrt(dx * dx + dy * dy) / 1000.0;

			  //Acumulate rotation with quaternion multiplication
			  var vec = new Vector3D(dy, dx, 0.0);
			  Textureq2.setFromAxisAngle(vec, angle);
			  Textureq2.normalize();
			  Texturequaternion = Texturequaternion.multiply(Textureq2, Texturequaternion);
			  Texturequaternion.normalize();
		  }
	  }
	  else {
		  if (ctrlKey == true) {
			  translate.x += dx / 100;
			  translate.y -= dy / 100;
		  }
		  else if (!(dx == 0 && dy == 0)) {
			  //Calculate angle and rotation axis
			  var angle = Math.sqrt(dx * dx + dy * dy) / 50.0;

			  //Acumulate rotation with quaternion multiplication
			  var vec = new Vector3D(dy, dx, 0.0);
			  q2.setFromAxisAngle(vec, angle);
			  q2.normalize();
			  quaternion = quaternion.multiply(q2, quaternion);
			  quaternion.normalize();
      }
	
      
    }
  }

  lastx = xx;
  lasty = yy;
}


mouseleave = function(event) {  
  pressed = -1;
}

keydown = function(event) {
	/*
    if (event.keyCode == 76) menuText.light = !menuText.light;
    if (event.keyCode == 85) menuText.TexturedView = !menuText.TexturedView;
    if (event.keyCode == 86) menuText.vertex = !menuText.vertex;
    if (event.keyCode == 78) menuText.normal = !menuText.normal;
    if (event.keyCode == 87) menuText.wireframe = !menuText.wireframe;
    if (event.keyCode == 84) menuText.texture = !menuText.texture;
	*/
    if (event.shiftKey)    
	{
		shiftKey = true;
		//alert(document.getElementById("glcanvas").style.cursor);
		//document.getElementById("glcanvas").style.cursor =  "pointer"; //"url('http://wiki-devel.sugarlabs.org/images/e/e2/Arrow.cur'), auto";
		document.getElementById("glcanvas").style.cursor =  "url('"+ color_picker_url +"'), auto";
		
		//$('*').css('cursor','pointer');
		//$('body').addClass('pointer');
		//requestAnimFrame(drawScene);
	}
	if (event.ctrlKey)  ctrlKey = true;
	if (event.keyCode == 18) altKey = true;
	//Commented out by CG because it makes using a stylus impossible
	//if (shiftKey && ctrlKey)
	//{
	//	if (((++menuText.ctrlShiftCounter ) % 20) == 0)
	//		alert("Copyright© SimplyColor3D 2018 ");
	//}
	
	 if ((event.which == 89 || event.keyCode == 89) && event.ctrlKey) {          // Ctrl + Y
		 historyRedo();
     }
	 if ((event.which == 90 || event.keyCode == 90) && event.ctrlKey) {          // Ctrl + Z
		 historyUndo();
     }
}

keyup = function(event) {
    if (!event.shiftKey)    
	{
		shiftKey = false;
		document.getElementById("glcanvas").style.cursor = "auto";
		//$('*').css('cursor','auto');
	}
	if (!event.ctrlKey)  ctrlKey = false;

	if (event.which == 18) altKey = false;
	// Open Model3D - M or 1
	if ( event.which === 77 || event.which === 49 ) {
		model3dBtn.domElement.click();
	}
	// Brush - B or 2
	if ( event.which === 66 || event.which === 50 ) {
		brushBtn.domElement.click();
	}
	// Open Fill - F or 3
	if ( event.which === 70 || event.which === 51 ) {
		fillBtn.domElement.click();
	}
	
	// Open Help - I or 4
	if ( event.which === 73 || event.which === 52 ) {
		helpBtn.domElement.click();
	}
}

//>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>MOUSE EVENTS