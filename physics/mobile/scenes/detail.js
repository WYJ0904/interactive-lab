// The detail scene continues play without recreating the simulation.
export function createDetail(player){
  return {
    feed:false, place:rect=>rect, overlay(){}, cancel(){},
    input(kind,x,y,id,t){player.pointer(kind,x,y,id,t);}
  };
}
