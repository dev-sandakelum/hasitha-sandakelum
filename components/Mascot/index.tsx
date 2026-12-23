"use client";

import { useId } from "react";
import { usePose } from "./usePose";
import type { MotionValue } from "framer-motion";

export type MascotState = "idle" | "listening" | "thinking" | "speaking" | "success" | "error";
export type MascotProps = { state: MascotState; volume: number | MotionValue<number>; size: number; replay?: number; onSuccessEnd?: () => void };

export function Mascot(props: MascotProps) {
  const {size}=props;
  const ref=usePose(props);
  const prefix = useId().replace(/[^a-zA-Z0-9_-]/g,"");
  const paint = (name:string) => "url(#"+prefix+name+")";
  const stops = (colors:string[]) => colors.map((color,i)=>
    <stop key={i} offset={i/(colors.length-1)} stopColor={color}/>);
  const linear = (name:string, colors:string[], x2=0, y2=1) =>
    <linearGradient id={prefix+name} x2={x2} y2={y2}>{stops(colors)}</linearGradient>;
  const glow = (name:string,color:string) =>
    <radialGradient id={prefix+name}><stop stopColor={color}/><stop offset="1" stopColor={color} stopOpacity="0"/></radialGradient>;
  const rear="M356 522C357 369 459 336 540 303Q637 270 604 226C564 174 668 126 688 130C646 177 684 207 722 217C870 256 838 335 849 383C863 436 937 419 1009 574Q1118 684 1082 838L316 876Z";
  const face="M606 221C654 286 548 406 448 453C324 511 284 616 268 741C255 824 146 1004 435 1047C634 1079 896 1084 930 944C998 671 941 559 731 483C658 456 674 395 698 356C755 267 675 237 606 221Z";
  const band="M234 584C321 377 659 309 914 491Q1014 560 1056 666L958 677C831 406 415 339 298 600L239 596Z";
  return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 1254 1254" role="img" aria-label="Smiling golden flame wearing AI headphones and a purple butterfly">
    <defs>
      {linear("night",["#130706","#210b08","#411b15"])}
      {linear("fire",["#ff7c19","#ff6510","#ffad21","#ffed83"],.28,1)}
      {linear("tip",["#ff8015","#ffab23","#ffba32","#ffd55c"],.05,1)}
      {linear("ember",["#ff7016","#ffaf20","#fff77b"])}
      {linear("band",["#86351a","#461714","#230b09","#33120e","#180605"])}
      {linear("leather",["#1b0807","#4b2120","#210b0a","#461a12","#170606","#722c12"],1,.24)}
      {linear("rim",["#ffb355","#592018","#260a08","#120303","#b94b14"],1,.1)}
      {linear("wing",["#ffa2cb","#ea81c4","#bd49a9"],.6,1)}
      {linear("iris",["#662005","#310800","#460c00","#9d3304"],-.15,1)}
      {linear("white",["#d9996a","#ffebbf"])}
      <radialGradient id={prefix+"body"} cx=".42" cy=".95" r=".88">
        {stops(["#fff591","#ffe381","#ffda68","#ffad29","#ff6911"])}
      </radialGradient>
      <radialGradient id={prefix+"cup"} cx=".62" cy=".4" r=".7">
        {stops(["#230b09","#391410","#200807","#9f3f17"])}
      </radialGradient>
      {glow("light","#ff8017")}{glow("pink","#ff7961")}{glow("core","#fff799")}
      {[5,14,36].map(n=><filter key={n} id={prefix+"blur"+n} x="-100%" y="-100%" width="300%" height="300%">
        <feGaussianBlur stdDeviation={n}/>
      </filter>)}
    </defs>
    <g data-part="backdrop">
      <path fill={paint("night")} d="M0 0H1254V1254H0Z"/>
      <ellipse cx="602" cy="647" rx="722" ry="680" fill={paint("light")} opacity=".32"/>
      <ellipse cx="593" cy="1070" rx="581" ry="108" fill={paint("light")} opacity=".9"/>
      <ellipse cx="580" cy="1068" rx="302" ry="23" fill="#ff9226" filter={paint("blur36")}/>
      <circle cx="121" cy="209" r="120" fill={paint("light")} opacity=".17"/>
    </g>
    <g ref={ref}>
    <g data-part="sparks" fill={paint("ember")}>
      {["M222 511C185 473 209 439 234 419Q252 404 258 377C308 479 225 458 222 511Z","M413 277C405 262 432 224 455 230C461 245 438 281 413 277Z","M898 403Q861 386 882 350Z","M1035 453C1043 381 920 430 1000 280C995 343 1045 335 1056 388Q1064 427 1035 453Z","M1093 553Q1083 544 1100 521Q1116 545 1093 553Z"].map(d=>
        <g key={d}><path d={d} fill="#ff5600" filter={paint("blur14")}/><path d={d} stroke="#ff9b1e" strokeWidth="2"/></g>)}
    </g>
    <g data-part="burst" opacity="0" fill="#ffe881">
      {Array.from({length:16},(_,i)=><ellipse key={i} rx="6" ry="13"/>)}
    </g>
    <g data-part="character">
    <g data-part="back-flame">
      <path d={rear} fill="#ff5000" filter={paint("blur36")}/>
      <path d={rear} fill={paint("fire")} stroke="#ff9229" strokeWidth="4"/>
      <path d="M366 450Q391 357 539 305Q616 285 612 243Q646 324 414 438Z" fill={paint("ember")}/>
    </g>
    <g data-part="headphones-back">
      <path d={band} fill={paint("band")} stroke="#ffac4e" strokeWidth="3"/>
      <path d="M212 633Q219 591 241 592L313 600L295 667Z" fill={paint("leather")}/>
      <path d="M294 618C108 629 71 925 254 937L372 692Z" fill={paint("rim")} stroke="#ff9d43" strokeWidth="4"/>
      <path d="M285 627C196 652 144 883 248 933L381 643Z" fill={paint("leather")}/>
    </g>
    <g data-part="body">
      <path d={face} fill="#ff7900" filter={paint("blur36")}/>
      <path d={face} fill={paint("body")}/>
      <ellipse cx="533" cy="838" rx="288" ry="219" fill={paint("core")} opacity=".48"/>
      <path d="M273 750Q286 543 457 449Q394 496 374 595Q336 702 273 750" fill="#ffda60" opacity=".48"/>
    </g>
    <g data-part="flame-tip">
      <path d="M688 130C622 145 560 202 646 230Q755 269 698 356Q628 459 772 506Q825 511 882 600C767 496 760 685 702 566Q657 482 666 417Q625 518 515 553Q429 594 455 668Q391 608 445 489Q326 563 303 631Q331 514 449 453Q656 344 606 222Q557 172 688 130Z" fill={paint("tip")} opacity=".7" filter={paint("blur5")}/>
      <path d="M704 342C610 509 558 471 526 550Q573 523 593 520Q657 482 704 342" fill="#ffbe34" opacity=".62"/>
      <path d="M659 405Q644 474 733 526T766 649Q781 596 719 551Q640 506 659 405" fill="#ff9320" opacity=".42"/>
    </g>
    <g data-part="blush">
      {[[354,903],[762,955]].map(([x,y])=><g key={x} transform={"translate("+x+" "+y+") rotate(8)"}>
        <ellipse rx="104" ry="80" fill={paint("pink")} opacity=".69"/>
        <path d="M-25 -10l-13 25M-6 -6l-13 26M13 -6L0 21M33 -3L21 23" stroke="#ff9053" strokeWidth="7" strokeLinecap="round"/>
      </g>)}
    </g>
    <g data-part="eyebrows" fill="#af4207">
      <path d="M360 726C385 699 443 692 464 728Q421 703 360 726M672 753C694 720 780 729 808 777Q746 732 672 753"/>
    </g>
    <g data-part="eyes">
    <g fill={paint("white")}>
      <path d="M339 850C325 778 457 754 459 837Q454 897 394 886Q346 880 339 850M652 857C695 781 793 810 783 881Q776 933 701 917Q650 903 652 857"/>
    </g>
    <g data-part="pupils" fill={paint("iris")}>
      <ellipse cx="419" cy="837" rx="45" ry="52" transform="rotate(12 419 837)"/>
      <ellipse cx="739" cy="871" rx="49" ry="53" transform="rotate(15 739 871)"/>
      <circle fill="#fff9ee" cx="438" cy="814" r="8"/>
      <circle fill="#fff9ee" cx="761" cy="849" r="8"/>
    </g>
    <g data-part="eyelids" fill="#531200">
      <path d="M339 855Q324 837 338 805C309 795 310 766 319 776Q337 791 356 780C342 765 345 741 352 753Q361 770 372 771C425 752 461 785 463 824C447 766 337 778 339 855Z"/>
      <path d="M652 857C660 810 712 786 766 811Q778 821 793 804C801 800 799 818 783 827Q797 846 821 835C837 831 812 862 797 856Q800 867 812 870Q807 881 786 872C776 814 694 803 652 857"/>
    </g>
    </g>
    <path data-part="happy" opacity="0" d="M349 851Q399 751 450 854M670 881Q728 784 782 895" fill="none" stroke="#571600" strokeWidth="18" strokeLinecap="round"/>
    <g stroke="#842305" strokeWidth="10" strokeLinecap="round" fill="none">
      <path data-part="mouth" d="M519 889C529 912 567 914 581 895"/>
      <ellipse data-part="open" cx="550" cy="900" rx="19" ry="22" fill="#872405" opacity="0"/>
      <path data-part="wavy" opacity="0" d="M510 906q10 -22 25 -10t25 0t30 14"/>
    </g>
    <g data-part="headphones">
      <path d="M706 434Q891 488 960 678L1056 663Q979 473 683 393Z" fill={paint("band")}/>
      <g transform="rotate(12 993 866)">
        <ellipse cx="966" cy="867" rx="107" ry="167" fill={paint("cup")}/>
        <ellipse cx="996" cy="867" rx="85" ry="164" fill={paint("leather")}/>
        <ellipse cx="1031" cy="859" rx="83" ry="151" fill={paint("rim")}/>
        <ellipse cx="1053" cy="857" rx="78" ry="135" fill={paint("cup")}/>
      </g>
      <path d="M960 678Q994 662 1059 669L1085 725Q1049 710 1016 729L970 724Z" fill={paint("leather")} stroke="#230805" strokeWidth="5"/>
      <g data-part="ai-text" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[true,false].map(blur=><g key={String(blur)} filter={blur?paint("blur5"):undefined}>
          <path d="M1057 913L1077 858L1084 911M1066 897L1081 896M1101 857L1095 910" stroke={blur?"#ff5500":"#fff0ad"} strokeWidth={blur?14:8}/>
          <path d="M1084 793Q1084 811 1096 813Q1084 819 1082 835Q1081 817 1069 815Q1081 809 1084 793" fill="#fff5bf"/>
        </g>)}
      </g>
    </g>
    <g data-part="butterfly" fill={paint("wing")} stroke="#c45399" strokeWidth="2">
      <path data-part="left-wing" d="M916 535C917 475 858 424 849 485Q847 515 875 529C840 528 827 583 871 575Q901 571 916 535Z"/>
      <path data-part="right-wing" d="M916 535C947 498 1019 509 984 550Q964 571 941 563C964 602 902 624 906 555Z"/>
    </g>
    </g>
    </g>
  </svg>;
}
