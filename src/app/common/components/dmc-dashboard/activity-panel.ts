import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Icon, navigation } from '../../../ui';

type Register = 'insideinward' | 'outside' | 'all';
export interface Overview {
  insideCount:number;
  outsideCount:number;
  outwardCount:number;
  pending:number;
  dispatched:number;
  received:number;
  recent:Array<{kind:Register; reference:string|null; status:number; created:string}>;
}

@Component({
  selector:'dmc-activity-panel', imports:[RouterLink,Icon,DatePipe,DecimalPipe],
  templateUrl:'./activity-panel.html', styleUrl:'./activity-panel.css'
})
export class ActivityPanel {
  @Input() data:Overview|null=null;
  @Input() failed=false;
  @Input() loading=true;
  readonly registers={insideinward:navigation[1],outside:navigation[2],all:navigation[3]};
  readonly statuses=[
    {key:'pending',label:'Pending',color:'#ef8529'},
    {key:'dispatched',label:'Dispatched',color:'#5374ef'},
    {key:'received',label:'Received',color:'#10a78e'}
  ] as const;

  ring(data:Overview){
    if(!data.outwardCount)return 'var(--line)';
    let offset=0;
    const stops=this.statuses.map(s=>{
      const start=offset;
      offset+=100*data[s.key]/data.outwardCount;
      return s.color+' '+start+'% '+offset+'%';
    });
    return 'conic-gradient('+stops.join(',')+',var(--line) '+offset+'% 100%)';
  }
}
