import type { LucideIcon } from "lucide-react";

type Props = {

icon: LucideIcon;

active?: boolean;

};

export default function AppIcon({

icon:Icon,

active

}:Props){

return(

<div className={active?"appIcon active":"appIcon"}>

<Icon size={18} strokeWidth={2.1}/>

</div>

);

}