/* ===== e37: review fixes, part 2 =====
   1) hands-on kills (rips, tears, pops) used to happen with the winner standing at her mark: she now walks in and
      does it by hand. When the original move hit too early to walk in first, the move is pushed back a few ticks and
      the loser stands until she arrives.
   2) energy kills keep their distance but she now casts (special) at the moment it lands.
   3) blood clouds: on any tick that adds a huge burst, most of the plain blood dots are thinned out so the cut,
      the reveal and the body pieces can be seen. Body pieces, organs and bones are never removed. */
const NC_A={"482": 31, "483": 3, "484": 3, "485": 57, "486": 5, "487": 9, "488": 20, "489": 5, "491": 27, "492": 35, "493": 31, "494": 71, "495": 9, "496": 13, "497": 9, "498": 20, "500": 7, "501": 11, "518": 11, "519": 11, "520": 6, "521": 21, "522": 7, "523": 5, "524": 10, "525": 11, "526": 7, "527": 13, "528": 35, "529": 9, "530": 7, "531": 7, "532": 11, "533": 9, "539": 1, "540": 11, "542": 11, "558": 11, "559": 9, "560": 15, "573": 11, "576": 17, "577": 11, "578": 41, "579": 19, "580": 9, "581": 11, "582": 31, "583": 37, "584": 25, "585": 11},NC_B={"503": 49, "505": 45, "507": 7, "508": 45, "509": 9, "510": 56, "512": 9, "513": 71, "514": 53, "515": 43, "516": 39, "517": 51, "561": 31, "562": 65, "563": 75, "564": 47, "566": 59, "567": 93, "568": 25, "570": 19, "572": 31, "574": 43, "575": 47},NC_THIN=new Set([482, 483, 484, 485, 486, 487, 488, 489, 491, 492, 493, 494, 495, 496, 497, 498, 500, 501, 503, 505, 507, 508, 509, 510, 511, 512, 513, 514, 515, 516, 517, 518, 519, 520, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530, 531, 532, 533, 535, 539, 540, 542, 558, 559, 560, 561, 562, 563, 564, 566, 567, 568, 570, 572, 573, 574, 575, 576, 577, 578, 579, 580, 581, 582, 583, 584, 585, 729, 730, 731, 732, 733, 734, 735, 736, 738, 739, 741]);

function ncThin(cx,n0){const p=cx.P.p;if(p.length-n0<90)return;let blood=0;for(let i=n0;i<p.length;i++)if(!p[i].img)blood++;if(blood<90)return;
  const keep=mx(.22,70/blood),out=p.slice(0,n0);for(let i=n0;i<p.length;i++){const q=p[i];if(q.img||U(0,1)<keep)out.push(q)}cx.P.p=out}
for(const f of LIST){const n=f.n,o=f.fx;
  if(NC_A[n]!=null){const K=NC_A[n],D=mx(0,14-K),K2=K+D;
    f.fx=(cx,t,c,d)=>{if(t===0)moves(cx,[[0,6,'walk',45],[6,mx(1,K2-12),'walk',92],[K2-6,13,'punch',116],[K2+7,8,'block',104]],'win',K2+26,100);
      const n0=cx.P.p.length;if(t<D){stand7(cx,c);if(t===D-1)FS('whoosh',.6)}else o(cx,t-D,c,d);if(NC_THIN.has(n))ncThin(cx,n0)}}
  else if(NC_B[n]!=null){const K=NC_B[n];
    f.fx=(cx,t,c,d)=>{if(t===0)moves(cx,[[mx(0,K-8),16,'special',0]],'win',K+30,0);const n0=cx.P.p.length;o(cx,t,c,d);ncThin(cx,n0)}}
  else if(NC_THIN.has(n)){f.fx=(cx,t,c,d)=>{const n0=cx.P.p.length;o(cx,t,c,d);ncThin(cx,n0)}}}
