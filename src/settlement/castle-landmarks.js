// Original GameOn landmark studies. All three fit the existing great-hall plot.
// Each builder works in local space: +z is the approach, y=0 is ground.
export const landmarks={
  hall:'Fortified Great Hall',
  palace:'Crown Manor',
  cathedral:'Roseglass Cathedral',
  belfry:'Copperbell Hall',
};

export const landmarkArtists={
  palace({cube,cyl,solid,roof,window,flag,shield}){
    const cream='#e2c493',sienna='#ae7256',plaster='#cc9d75',tile='#8e483d',ridge='#6c3734',oak='#613e30',gold='#e9bf71';
    cube(0,.20,0,4.88,.40,5.0,sienna);
    cube(0,2.25,0,4.58,3.84,3.98,plaster);
    for(const y of [.49,2.42,4.14])cube(0,y,0,4.73,.17,4.13,cream);
    const r=(x,y,z,w,d,h,a=0)=>roof(x,y,z,w,d,h,a,[tile,'#ad5a44',ridge]);
    r(0,4.22,-.08,4.88,4.24,1.62,Math.PI/2);
    // Two narrow projecting wings turn the entrance into a recessed loggia.
    for(const side of [-1,1]){
      const x=side*1.58;
      cube(x,2.49,1.04,1.49,4.50,2.68,side<0?'#cfaa85':'#d7b18b');
      cube(x,4.73,1.04,1.57,.17,2.80,cream);
      r(x,4.82,1.04,1.67,2.84,1.62);
      for(const y of [1.05,3.05])window(x,y,2.42,.65,1.11);
      for(const z of [-1.32,-.10,1.53])window(side*2.34,2.75,z,.57,1.03,side*Math.PI/2);
      for(const z of [-1.18,.50,1.74])window(side*2.34,.85,z,.52,.93,side*Math.PI/2);
      solid([[-.28,0],[.28,0],[.43,.62],[0,.52],[-.43,.62]],.055,'#855441',x,3.03,2.50);
      for(let j=0;j<4;j++)cyl(x+(j-1.5)*.18,3.56,2.54,.12,.07,.25,5,j%2?'#78813e':'#597b49');
    }
    cube(0,2.53,2.02,1.59,.19,1.02,cream);
    for(const x of [-.62,.62])cube(x,1.38,2.38,.17,2.25,.17,cream);
    for(const x of [-.64,-.32,0,.32,.64])cube(x,2.76,2.50,.076,.39,.073,oak);
    cube(0,2.98,2.50,1.47,.092,.09,oak);
    window(0,3.06,1.99,.77,1.11);
    solid([[-.51,0],[.51,0],[.51,1.19],[0,1.63],[-.51,1.19]],.10,oak,0,.45,2.01);
    for(let i=0;i<3;i++)cube(0,.10+i*.10,2.66-i*.13,1.43,.19,.36,cream);
    cube(0,5.61,-.45,1.09,.79,1.11,cream);
    r(0,6.00,-.45,1.34,1.33,.67);
    shield(0,5.64,.14);
    flag(.08,6.65,-.46,.21,true);
    cyl(-1.28,5.52,-1.44,.19,.22,.96,6,sienna);
    cyl(-1.28,6.02,-1.44,.25,.23,.11,6,gold);
  },
  cathedral({cube,cyl,solid,roof,window}){
    const pale='#d9d2bd',light='#f0dec0',base='#9c9690',dark='#324757',purple='#774c85',teal='#4ea6ad',gold='#e1ad65';
    const r=(x,y,z,w,d,h,a=0)=>roof(x,y,z,w,d,h,a,['#536d8d','#627f9e','#3c506a']);
    const pointed=(x,y,z,w,h,tint,a=0)=>{
      solid([[-w/2,0],[w/2,0],[w/2,h*.67],[w*.25,h*.89],[0,h],[-w*.25,h*.89],[-w/2,h*.67]],.065,light,x,y,z,a);
      solid([[-w*.35,.08],[w*.35,.08],[w*.35,h*.64],[w*.17,h*.79],[0,h*.88],[-w*.17,h*.79],[-w*.35,h*.64]],.08,tint,x,y,z,a);
    };
    const disk=(x,y,z,s,tint)=>{
      solid(Array.from({length:16},(_,i)=>[s*Math.cos(i*Math.PI/8),s*Math.sin(i*Math.PI/8)]),.045,tint,x,y,z);
    };
    cube(0,.22,-.04,4.81,.44,5.44,base);
    cube(0,2.48,-.31,2.72,4.52,4.73,pale);
    r(0,4.77,-.27,2.96,4.96,1.49);
    cube(0,2.08,-.58,4.22,2.72,2.43,pale);
    r(0,3.45,-.58,2.57,4.48,1.18,Math.PI/2);
    for(const side of [-1,1]){
      const x=side*1.58;
      cube(x,2.95,1.61,1.10,5.52,1.46,pale);
      for(const y of [1.41,4.40,5.57])cube(x,y,1.61,1.25,.15,1.59,light);
      pointed(x,4.60,2.36,.60,.78,dark);
      pointed(side*2.15,4.55,1.64,.60,.87,dark,side*Math.PI/2);
      cyl(x,5.83,1.61,.72,.80,.48,8,light,Math.PI/8);
      cyl(x,6.72,1.61,.19,.78,1.52,8,'#536d8d',Math.PI/8);
      cyl(x,7.57,1.61,.037,.20,.29,8,'#627f9e',Math.PI/8);
      cyl(x,7.79,1.61,.082,.062,.20,8,gold);
      for(const z of [-2.19,-1.48,.35]){
        cube(side*1.42,1.62,z,.23,2.63,.29,light);
        if(z===-1.48)pointed(side*1.37,3.02,z+.29,.49,1.05,side<0?teal:purple,side*Math.PI/2);
      }
      pointed(side*2.14,1.34,-.66,.85,1.59,side<0?teal:purple,side*Math.PI/2);
    }
    pointed(0,.40,2.088,1.34,1.96,'#644736');
    disk(0,3.52,2.092,.70,light);
    disk(0,3.52,2.118,.57,dark);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      disk(.365*Math.cos(a),3.52+.365*Math.sin(a),2.15,.13,i%2?teal:purple);
    }
    disk(0,3.52,2.16,.128,gold);
    for(let i=0;i<3;i++)cube(0,.10+i*.095,2.68-i*.14,1.59,.18,.35,light);
    cube(0,6.36,-.63,.085,.62,.085,gold);
    cube(0,6.49,-.63,.38,.08,.087,gold);
  },
  belfry({cube,cyl,solid,roof,window,flag,shield}){
    const sage='#769888',verdigris='#4b7d70',deep='#36655c',stone='#b6a991',light='#ddcfab',wood='#644338',dark='#4c4b48',bronze='#bd8852';
    const r=(x,y,z,w,d,h,a=0)=>roof(x,y,z,w,d,h,a,[verdigris,sage,deep]);
    cube(0,.22,0,4.81,.43,5.18,stone);
    cube(.43,1.62,-.20,3.54,2.84,4.02,'#c4a17e');
    r(.43,3.14,-.20,3.62,3.84,1.37,Math.PI/2);
    for(const y of [.55,2.92])cube(.47,y,-.20,3.60,.15,4.10,light);
    for(const z of [-1.24,-.14,1.02])window(2.22,1.52,z,.58,1.02,Math.PI/2);
    for(const x of [.03,1.47])window(x,1.62,1.84,.54,1.01);
    // An open timber-covered entry facing the courtyard.
    r(.62,1.88,2.12,2.64,1.05,.56);
    for(const x of [-.47,.67,1.74])cube(x,1.09,2.55,.13,1.63,.13,wood);
    solid([[-.49,0],[.49,0],[.49,1.08],[0,1.48],[-.49,1.08]],.08,wood,.66,.39,1.84);
    cube(.59,.17,2.55,2.65,.22,.53,light);
    // A single square tower with an open upper cage and a cast bronze bell.
    const x=-1.36,z=-.77;
    cube(x,2.74,z,1.79,5.09,1.86,stone);
    for(const y of [.53,2.24,3.92,5.18,6.77])cube(x,y,z,1.97,.16,1.99,light);
    for(const a of [-1,1]){
      window(x,2.49,z+a*.945,.53,.98,a<0?Math.PI:0);
      window(x+a*.91,3.99,z,.48,.85,a*Math.PI/2);
    }
    shield(x,4.56,z+.95);
    for(const a of [-1,1])for(const b of [-1,1])cube(x+a*.72,5.97,z+b*.72,.32,1.52,.32,stone);
    cube(x,6.56,z,1.60,.13,.17,wood);
    cyl(x,6.26,z,.27,.28,.43,10,bronze);
    cyl(x,5.91,z,.28,.45,.30,10,'#cc9c61');
    cyl(x,5.74,z,.46,.49,.11,10,bronze);
    cyl(x,5.62,z,.07,.08,.17,8,dark);
    cyl(x,7.00,z,1.16,1.46,.35,4,deep,Math.PI/4);
    cyl(x,7.59,z,.61,1.19,.84,4,verdigris,Math.PI/4);
    cyl(x,8.22,z,.105,.63,.50,4,sage,Math.PI/4);
    flag(x,8.47,z,.22,true);
  },
};
