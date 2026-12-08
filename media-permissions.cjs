function installMediaPermissions(session,grantFor){
  session.setPermissionCheckHandler((wc,permission,_origin,details)=>{
    const grant=grantFor(wc);if(permission!=='media'||!grant)return false;
    return details?.mediaType==='audio'?!!grant.audio:!!grant.video;
  });
  session.setPermissionRequestHandler((wc,permission,callback,details)=>{
    const grant=grantFor(wc),types=details?.mediaTypes;
    callback(permission==='media' && !!grant && Array.isArray(types) && types.length>0 && types.every(type=>type==='video'?grant.video:type==='audio'?grant.audio:false));
  });
}
module.exports={installMediaPermissions};
