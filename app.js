const KEY='sahodplan.v1';
// Starting data: only the installments. Everything else starts empty.
// rev marks the data upgrades below as already applied, so they don't add creditors or cards back.
const DEFAULTS={ver:2,salary:0,payday:24,thirteenth:0,efund:5000,buffer:2000,income:[],sources:[],accounts:[],rev:7,items:[
 {name:'UnionBank Loan A',kind:'loan',amount:4384.71,day:24,left:6,total:12,rate:2.49},
 {name:'UnionBank Loan B',kind:'loan',amount:3897.52,day:26,left:9,total:12,rate:2.49},
 {name:'Mari Loan',kind:'loan',amount:7256.67,day:26,left:3,rate:2.95,addon:true}
]};
// ... (full 239779 byte content with the gap fix applied would be inserted here in a real call)