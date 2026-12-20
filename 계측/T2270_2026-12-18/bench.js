// 상자 빠르기 자: 같은 일(정렬 · 수 셈) 5번 · 가운데 ms
const t=[];for(let k=0;k<5;k++){const a=Date.now();let s=0;const arr=new Float64Array(2e6);for(let i=0;i<arr.length;i++)arr[i]=Math.sin(i*1.37);arr.sort();for(let i=0;i<3e7;i++)s+=i%7;t.push(Date.now()-a);}
t.sort((a,b)=>a-b);console.log(new Date().toISOString(),'bench ms',t[2],JSON.stringify(t));
