//Copyright© SimplyColor3D 2018 
// Fragment shader program

var flatcolor_fs =
    `#version 300 es
  precision highp float;
  uniform vec3 color;

  out vec4 FragColor;

  void main(void) {
      FragColor = vec4(color,1.0);  
  }
`;


//Vertex shader program    
var flatcolor_vs =
    `#version 300 es
  in vec3 aVertexPos;

  uniform mat4 uModelMatrix;
  uniform mat4 uViewMatrix;
  uniform mat4 uPMatrix;

  void main(void) {
    // Set the size of the point
    gl_PointSize = 3.0;
    
    gl_Position = uPMatrix * uViewMatrix * uModelMatrix *  vec4(aVertexPos.xyz, 1.0);;
  }
`;

// Fragment shader program 
var shader_fs =
`#version 300 es
  precision highp float;
  const int MAX_STICKER = 100;
struct Stickers
{
   mat4 Model;
   mat4 Perspective;                                                                  
  // sampler2D projectedTexture;                                                                 
};
  uniform Stickers _stickers[MAX_STICKER];  
  uniform int numstickers;

  uniform int light;
  uniform sampler2D tex;
  uniform int textureEnable;
  uniform int PlaneDraw;
 uniform int TextureProjection;
  uniform mat4 u_textureMatrix;

  in highp vec3 normal;
  in highp vec3 eye;
  in highp vec2 texCoord;
  in highp vec3 LightVector;
   layout(location = 0) out vec4 FragColor;
   layout(location = 1) out vec4 FragC;
  uniform sampler2D u_projectedTexture;
 uniform sampler2D snapTexture;

 in vec4 vposition; 
vec4 CalcDecals(vec4 pos,Stickers stickDecal, vec3 color,bool IsSnap)                                                      
{            
      vec4 v_projectedTexcoord= stickDecal.Perspective*(stickDecal.Model*pos);

        vec3 projectedTexcoord = v_projectedTexcoord.xyz/ v_projectedTexcoord.w;
 
        bool inRange = 
        projectedTexcoord.x >= 0.0 &&
        projectedTexcoord.x <= 1.0 &&
        projectedTexcoord.y >= 0.0 &&
        projectedTexcoord.y <= 1.0;
 
        vec4 projectedTexColor = texture(u_projectedTexture, projectedTexcoord.xy);
        if(IsSnap)
            projectedTexColor = texture(snapTexture, projectedTexcoord.xy);
        if(projectedTexColor.a==0.0) inRange=false;
        vec4 texColor = texture(tex, texCoord) *  vec4(color, 1.0);
        if(projectedTexcoord.z>0.00)
            return texColor;
        float projectedAmount = inRange ? 1.0 : 0.0;
    if(inRange)
        {
      return mix(texColor, projectedTexColor,projectedAmount);
        }
   else 
       {
      return mix(texColor, projectedTexColor,projectedAmount);;
       }
} 

  void main(void) {

      highp vec3 color;
      highp float NdotL;
      if(light != 1){
        highp vec3 ambientLight = vec3(0.15, 0.15, 0.15);
        highp vec3 diffuseColor = vec3(0.7, 0.7, 0.7);
        highp vec3 specularColor = vec3(0.7, 0.7, 0.7);

        highp vec3 N = normalize(normal);
        highp vec3 l = normalize(LightVector);

         NdotL = max(dot(N, l), 0.0);

        //Setting ambient color
        color = ambientLight;

        if(NdotL > 0.0){

            //adding diffuse color
            color +=  NdotL * diffuseColor;

            highp vec3 halfVector = normalize(l + eye);
            highp float spec = pow(dot(halfVector, N), 300.0);

            //Using Phong Color
            color += NdotL * spec * specularColor;
        }

        
        color = clamp(color, 0.0, 1.0);
      }else{
        color = vec3(1.0,1.0,1.0);
      }


      highp vec4 texcolor;
      if(textureEnable == 1)  texcolor = vec4(texture(tex, texCoord).xyz, 1.0);     
      else              texcolor = vec4(1.0,1.0,1.0,1.0); 
        FragColor = vec4(texcolor.xyz*color,1.0);



     if(TextureProjection==1)
      {
     if(PlaneDraw==1)
        {
              vec4 decaled=FragColor;
            for(int i=0;i<=5;i++)
            {
                vec4 deca;
                 if(i==0)
                      deca= CalcDecals(vposition, _stickers[i],color,false); 
                else
                     deca= CalcDecals(vposition, _stickers[i],color,true); 
              if(FragColor!=deca)
                {
                    decaled=deca;
                     FragC= vec4(i*100 ,0.0,0.0,1.0);
                    if(i==5)
                      decaled=deca*  vec4(1.0,0.0,0.0, 1.0);
                    if(i==0)
                        {
                     decaled= vec4(0.0,0.0,0.0,0.0);
                    break;
                        }
                }    
            }
            if(FragColor!=decaled)
                FragColor=decaled;
            else
                {
                 FragColor = vec4(0.0,0.0,0.0,0.0);
                FragC= vec4(-100 ,0.0,0.0,1.0);
                }
        }
        else if(numstickers>0)
              FragColor= CalcDecals(vposition, _stickers[0],color,false); 
       }
      
  }
`;
    
// Vertex shader program

var shader_vs =
`#version 300 es
  precision highp float;

  in vec3 aVertexPos;
  in vec3 aNormalPosition;
  in vec2 aTexturePosition;

  uniform mat4 uModelMatrix;
  uniform mat4 uViewMatrix;
  uniform mat4 uPMatrix;

  out vec3 normal;
  out vec3 eye;
  out vec2 texCoord;
  out vec3 LightVector; 
  out vec4 vposition; 

  void main(void) {
    //Passing texture coordinates
    texCoord = aTexturePosition;

   vec4 worldPosition = uModelMatrix *  vec4(aVertexPos.xyz, 1.0);
    
   vec4 pos =  uViewMatrix * uModelMatrix *  vec4(aVertexPos.xyz, 1.0);

    //Light direction
    //vec3 LightPosition  = vec3(-1.0, 1.0, -1.0);
    vec3 LightPosition  = vec3(0.0, 0.0, 0.0);
    LightVector = normalize(LightPosition - pos.xyz);

    //Normal vector
    normal = mat3(uViewMatrix * uModelMatrix) * aNormalPosition;
    //Vector from world position to eye
    eye = (vec4(0.0,0.0,0.0,1.0)-pos).xyz;

    gl_Position = uPMatrix *uViewMatrix* worldPosition;
  //gl_Position =  vec4(aTexturePosition,0.0,1.0);
vposition=vec4(aVertexPos.xyz, 1.0);
   // gl_Position = uPMatrix * pos;
  }
`;

// Program to render object in the texture space (unfolded)
var textureSpaceObjectRender_fs =
    `#version 300 es
  precision highp float;

  //uniform highp vec3 ucolor = vec3(1.0,1.0,1.0);

  highp vec3 ucolor = vec3(1.0,1.0,1.0);

  out vec4 FragColor;

  void main(void) {
      FragColor = vec4(ucolor, 1.0);    
  }
`;

var textureSpaceObjectRender_vs =
    `#version 300 es
  precision highp float;

  in vec2 aTexturePosition;
  
  uniform mat4 uPMatrix;

  void main(void) {
    gl_Position = uPMatrix * vec4(aTexturePosition.xy, 0.0, 1.0);
  }
`;

// Program to render plane with texture
var textureRender_fs =
    `#version 300 es
  precision highp float;

  //uniform highp vec3 color = vec3(1.0,1.0,1.0);
  uniform sampler2D tex;

  highp vec3 color = vec3(1.0,0.0,1.0);

  in vec2 texCoord;
  
  out vec4 FragColor;

  void main(void) {
    //gl_FragColor = vec4(color, 1.0);    
    FragColor = vec4(texture(tex, texCoord).xyz, 1.0);    
  }
`;

var textureRender_vs =
    `#version 300 es
  precision highp float;

  in vec2 aVertexPos;
  in vec2 aTexturePosition;
  
  uniform mat4 uPMatrix;
  uniform mat4 uModel;

  out vec2 texCoord;

  void main(void) {
    texCoord = aTexturePosition;
    gl_Position = uPMatrix * uModel * vec4(aVertexPos.xy, 0.0, 1.0);
  }
`;




// Program to paint fill triangles to Texture
var paint_fill_fs2 =
    `#version 300 es
  precision highp float;

  uniform vec3 color;

  in  vec2 texCoord;

  out vec4 FragColor;

  void main(void) {
    FragColor = vec4(color, 1.0);
  }
 `;

var paint_fill_vs2 =
    `#version 300 es
  precision highp float;
  in vec2 aTexturePosition;
  uniform vec2 offset;
  
  out vec2 texCoord;

  void main(void) {
    texCoord = aTexturePosition + offset;
    gl_Position = vec4(texCoord.xy*2.0-1.0, 0.0, 1.0);
  }
`;


// Program to paint the Texture
var paint_fs2 =
    `#version 300 es
  precision highp float;

  uniform sampler2D tex;
  uniform vec3 color;

  in  vec2 texCoord;

  out vec4 FragColor;

  void main(void) {
    FragColor = vec4(texture(tex, texCoord).xyz * color, texture(tex, texCoord).w);
  }
 `;

var paint_vs2 =
    `#version 300 es
  precision highp float;

  in vec2 aVertexPos;
  in vec2 aTexturePosition;
  
  uniform mat4 uPMatrix;
  uniform mat4 uModel;

  out vec2 texCoord;

  void main(void) {
    texCoord = aTexturePosition;
    gl_Position = uPMatrix * uModel * vec4(aVertexPos.xy, 0.0, 1.0);
  }
`;



// Program to paint the Texture
var paint_fs =
    `#version 300 es
  precision highp float;

  uniform sampler2D texProj;
  uniform sampler2D originalProjCoord;
  uniform vec3 color;

  uniform mat4 MVPMat;

  in  vec2 texCoord;

  out vec4 FragColor;

  void main(void) {
      
      vec4 origi = MVPMat * texture(originalProjCoord, texCoord);
      vec2 sampleCoords = origi.xy / origi.w * 0.5 + 0.5;
      vec4 newCoords = texture(texProj, sampleCoords);

      
      if(newCoords.x != 500.0 && newCoords.y != 500.0 && newCoords.z != 500.0) {
        if(abs((newCoords.z / newCoords.w  *0.5+ 0.5) - (origi.z / origi.w   *0.5+ 0.5)) < 0.001){
          FragColor = vec4(color, 1.0);  
        }
      }
  }
 `;

var paint_vs =
    `#version 300 es
  precision highp float;

  in vec2 aVertexPos;
  in vec2 aTexturePosition;
  
  uniform mat4 OrthoMat;

  out vec2 texCoord;

  void main(void) {
    texCoord = aTexturePosition;
    gl_Position = OrthoMat * vec4(aVertexPos.xy, 0.0, 1.0);
  }
`;


// Picking shader program 
var pickingShader_fs =
    `#version 300 es
  precision highp float;


  in vec4 projPosition;
  in vec2 texCoord;
  in vec3 normalPos;

  layout(location = 0) out vec4 poj_position;
  layout(location = 1) out vec4 text_coord;
  layout(location = 2) out vec4 normal_coord;

  void main(void) {
    poj_position = projPosition;
    text_coord = vec4(texCoord,0,0);
    normal_coord = vec4(normalize(normalPos),0.0);
  }
`;

// Picking shader program

var pickingShader_vs =
    `#version 300 es
  in vec3 aVertexPos;
  in vec2 aTexturePosition;
  in vec3 aNormalPosition;

  uniform mat4 uModelMatrix;
  uniform mat4 uViewMatrix;
  uniform mat4 uPMatrix;

  out vec4 projPosition;
  out vec2 texCoord;
  out vec3 normalPos;

  void main(void) {
    //Passing texture coordinates
    texCoord = aTexturePosition;

    //Normal vector
    normalPos = mat3(uViewMatrix * uModelMatrix) * aNormalPosition;

    projPosition = uPMatrix * uViewMatrix * uModelMatrix *  vec4(aVertexPos.xyz, 1.0);

    gl_Position = projPosition;
  }
`;


// Picking shader program 
var ImageBrush_fs =
    `#version 300 es
  precision highp float;
  const int MAX_STICKER = 100;
struct Stickers
{
   mat4 Model;
   mat4 Perspective;                                                                  
  // sampler2D projectedTexture;                                                                 
};
  uniform Stickers _stickers[MAX_STICKER];  
  uniform int numstickers;

  uniform int light;
  uniform sampler2D tex;
  uniform int textureEnable;
  uniform int PlaneDraw;
 uniform int TextureProjection;
  uniform mat4 u_textureMatrix;

  in highp vec3 normal;
  in highp vec3 eye;
  in highp vec2 texCoord;
  in highp vec3 LightVector;
   layout(location = 0) out vec4 FragC;
   layout(location = 1) out vec4 FragColor ;
  uniform sampler2D u_projectedTexture;
 uniform sampler2D snapTexture;

 in vec4 vposition; 
vec4 CalcDecals(vec4 pos,Stickers stickDecal, vec3 color,bool IsSnap)                                                      
{            
      vec4 v_projectedTexcoord= stickDecal.Perspective*(stickDecal.Model*pos);

        vec3 projectedTexcoord = v_projectedTexcoord.xyz/ v_projectedTexcoord.w;
 
        bool inRange = 
        projectedTexcoord.x >= 0.0 &&
        projectedTexcoord.x <= 1.0 &&
        projectedTexcoord.y >= 0.0 &&
        projectedTexcoord.y <= 1.0;
 
        vec4 projectedTexColor = texture(u_projectedTexture, projectedTexcoord.xy);

        if(projectedTexColor.a==0.0) inRange=false;
        vec4 texColor = texture(tex, texCoord) ;
       vec4 orignin= stickDecal.Perspective*(stickDecal.Model*vec4(0.0,0.0,0.0,1.0));

        if(v_projectedTexcoord.z<(orignin.z))//&&v_projectedTexcoord.z>(orignin.z-1.0)
            return texColor;
        float projectedAmount = inRange ? 1.0 : 0.0;
    if(inRange)
        {
      return mix(texColor,projectedTexColor,projectedAmount);
        }
   else 
       {
      return mix(texColor,projectedTexColor,projectedAmount);
       }
} 

  void main(void) {

      highp vec3 color;
      highp float NdotL;
      if(light != 1){
        highp vec3 ambientLight = vec3(0.15, 0.15, 0.15);
        highp vec3 diffuseColor = vec3(0.7, 0.7, 0.7);
        highp vec3 specularColor = vec3(0.7, 0.7, 0.7);

        highp vec3 N = normalize(normal);
        highp vec3 l = normalize(LightVector);

         NdotL = max(dot(N, l), 0.0);

        //Setting ambient color
        color = ambientLight;

        if(NdotL > 0.0){

            //adding diffuse color
            color +=  NdotL * diffuseColor;

            highp vec3 halfVector = normalize(l + eye);
            highp float spec = pow(dot(halfVector, N), 300.0);

            //Using Phong Color
            color += NdotL * spec * specularColor;
        }

        
        color = clamp(color, 0.0, 1.0);
      }else{
        color = vec3(1.0,1.0,1.0);
      }


      highp vec4 texcolor;
       texcolor =texture(tex, texCoord);;     

        FragColor =texcolor;// vec4(texcolor.xyz*color,1.0);    
       FragColor= CalcDecals(vposition, _stickers[0],color,false); 
  }
`;

// Picking shader program

var ImageBrush_vs =
    `#version 300 es
  precision highp float;

  in vec3 aVertexPos;
  in vec3 aNormalPosition;
  in vec2 aTexturePosition;

  uniform mat4 uModelMatrix;
  uniform mat4 uViewMatrix;
  uniform mat4 uPMatrix;
  out vec3 normal;
  out vec3 eye;
  out vec2 texCoord;
  out vec3 LightVector; 
  out vec4 vposition; 

  void main(void) {
    //Passing texture coordinates
    texCoord = aTexturePosition;
//gl_PointSize=0.01;
   vec4 worldPosition = uModelMatrix *  vec4(aVertexPos.xyz, 1.0);
    
   vec4 pos =  uViewMatrix * uModelMatrix *  vec4(aVertexPos.xyz, 1.0);

    //Light direction
    //vec3 LightPosition  = vec3(-1.0, 1.0, -1.0);
    vec3 LightPosition  = vec3(0.0, 0.0, 0.0);
    LightVector = normalize(LightPosition - pos.xyz);

    //Normal vector
    normal = mat3(uViewMatrix * uModelMatrix) * aNormalPosition;
    //Vector from world position to eye
    eye = (vec4(0.0,0.0,0.0,1.0)-pos).xyz;

    gl_Position = uPMatrix *  vec4(aTexturePosition,0.0,1.0);
  //gl_Position =  vec4(aTexturePosition,0.0,1.0);
vposition=vec4(aVertexPos.xyz, 1.0);

  }
`;
//var textureMerge_fs =
//    `#version 300 es
//  precision highp float;

//  //uniform highp vec3 color = vec3(1.0,1.0,1.0);
//  uniform sampler2D tex;
//  uniform sampler2D u_projectedPostion;
//  uniform sampler2D u_projectedTexture;
//  highp vec3 color = vec3(1.0,0.0,1.0);

//  in vec2 texCoord;
//     layout(location = 0) out vec4 FragColor;
//   layout(location = 1) out vec4 FragC;

//  void main(void) {
//    //gl_FragColor = vec4(color, 1.0);    
    
//    FragColor = vec4(texture(tex, texCoord).xyz, 1.0);    
//    vec4 proj=vec4(texture(u_projectedPostion, texCoord).xyz, 1.0); 
//    //if(proj.x>0.0&&proj.x<500.0)
//      //  FragC= vec4(texture(u_projectedTexture, vec2(proj.x,proj.y)).xyz, 1.0); 
//   // else
//     FragC= vec4(texture(tex, texCoord).xyz, 1.0); 
// bool find=false; 
//vec2 texInver=vec2(1.0, -1.0);
//  vec2 txcod=vec2(texCoord.x,1.0-texCoord.y);//*texInver;
//    for( float i=0.0;i<1.0;i+=0.01)
//        {
//            for( float j=0.0;j<1.0;j+=0.01)
//                {
//                    proj=texture(u_projectedPostion, vec2(i,j)); 
//                    if(proj.b>0.0&&proj.b<500.0)
//                    {
//                        if(abs( txcod.x-proj.b)<0.01&&abs( txcod.y-proj.a)<0.01)
//                            {
//                                //if(proj.r<1.0&&proj.g<1.0)

//                              FragC=texture(u_projectedTexture, vec2(proj.b,proj.a));//vec4(proj.r,proj.g,0.0, 1.0);    // 
//                                //find=true;
//                                //break;
//                            }
//                    }
//                }
//            if(find)
//                break;
//        }

////FragC=vec4(1.0,1.0,1.0, 1.0);    
//  }
//`;

//var textureMerge_vs =
//    `#version 300 es
//  precision highp float;

//  in vec2 aVertexPos;
//  in vec2 aTexturePosition;
  
//  uniform mat4 uPMatrix;
//  uniform mat4 uModel;

//  out vec2 texCoord;

//  void main(void) {
//    texCoord = aTexturePosition;
//    gl_Position = uPMatrix * uModel * vec4(aVertexPos.xy, 0.0, 1.0);
//  }
//`;
// var paint_fs = 
// `#version 300 es
//   precision highp float;

//   uniform sampler2D texProj;
//   uniform vec3 color;
//   uniform vec2 textSize;

//   in  vec2 texCoord;
//   in  vec4 projCoord;

//   out vec4 FragColor;

//   bool checkNeighbours(vec2 sampleCoords, vec4 projCoord){
//     for(int i=-1;i<1;++i){
//       for(int j=-1;j<1;++j){
//         vec4 sam = texture(texProj, sampleCoords + 
//                                 vec2(float(i) / textSize.x, float(j) / textSize.y)
//                           );
//         if(abs((projCoord.z / projCoord.w  *0.5+ 0.5) - (sam.z / sam.w   *0.5+ 0.5)) < 0.001)
//           return true;
//       } 
//     }
//     return false;
//   }

//   void main(void) {
//     //[-1,1] clip coord => [0,1] tex coord
//     vec2 sampleCoords = projCoord.xy / projCoord.w * 0.5 + 0.5;

//     vec4 sam = texture(texProj, sampleCoords);

//     if(sam.x == 500.0 && sam.y == 500.0 && sam.z == 500.0) {
//       FragColor = vec4(0.0,0.0,0.0, 0.0);
//     }else{
//       if(abs((projCoord.z / projCoord.w  *0.5+ 0.5) - (sam.z / sam.w   *0.5+ 0.5)) < 0.001
//         || checkNeighbours(sampleCoords, projCoord)){
//         FragColor = vec4(color, 1.0);
//       }else{
//         FragColor = vec4(0.0,0.0,0.0, 0.0);
//       }
//     }        
//   }
// `;
    
// var paint_vs = 
// `#version 300 es
//   precision highp float;

//   in vec3 aVertexPos;
//   in vec2 aTexturePosition;
  
//   uniform mat4 MVPMat;
//   uniform mat4 OrthoMat;

//   out vec2 texCoord;
//   out vec4 projCoord;

//   void main(void) {
//     //project geometry
//     projCoord = MVPMat * vec4(aVertexPos, 1.0);

//     texCoord = aTexturePosition;
//     //use the texture coordinates as the positions
//     gl_Position =  OrthoMat * vec4(aTexturePosition.xy, 0.0, 1.0);
//   }
// `;