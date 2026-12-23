export type Config = {
  name:string; endpoint:string; auth:string; params:string;
  fields: Record<"id"|"title"|"body"|"type"|"createdAt",string>;
};
export type Notice = Config["fields"] & {updatedAt?:string;seen?:boolean;done?:boolean;source?:unknown;state?:unknown};
export type Source = { builtin?:"tecmis"; id:string;name:string;enabled:boolean;updated:string;error:string;items:Notice[];protected:boolean };
export const initial:Config={name:"",endpoint:"",auth:"",params:"",fields:{id:"id",title:"title",body:"body",type:"type",createdAt:"createdAt"}};


// The upstream seen flag describes the external feed, not this owner's reads.
export function mergeTechmis(previous:Notice[], incoming:Notice[]) {
  const seen = new Map(previous.map(item=>[item.id,item.seen===true]));
  return incoming.map(item=>({...item,seen:seen.get(item.id)??false}));
}
