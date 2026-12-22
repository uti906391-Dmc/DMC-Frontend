import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, startWith, Subject, switchMap } from 'rxjs';
import { Commonservice } from '../../services/common/commonservice';
import { Icon, navigation, profile } from '../../../ui';

import { ActivityPanel, Overview } from './activity-panel';

@Component({
  selector:'app-dmc-dashboard', imports:[ActivityPanel,RouterLink,Icon,DatePipe,DecimalPipe],
  templateUrl:'./dmc-dashboard.html', styleUrl:'./dmc-dashboard.css'
})
export class DmcDashboard {
  readonly user=profile();
  readonly tools=navigation.slice(4,7);
  readonly metrics=[
    {...navigation[1],key:'insideCount'},
    {...navigation[2],key:'outsideCount'},
    {...navigation[3],key:'outwardCount'},
    {path:'/outward',title:'Pending dispatch',icon:'clock',key:'pending'}
  ] as const;
  private http=inject(HttpClient);
  private url=inject(Commonservice).Api_Url+'/dashboard/overview';
  private refreshes=new Subject<void>();
  readonly overview=signal<Overview|null>(null);
  readonly loading=signal(true);
  readonly failed=signal(false);
  readonly updated=signal(new Date());

  constructor(){
    this.refreshes.pipe(
      startWith(undefined),
      switchMap(()=>this.http.get<Overview>(this.url).pipe(catchError(()=>of(null)))),
      takeUntilDestroyed()
    ).subscribe(result=>{
      this.loading.set(false);
      this.failed.set(!result);
      if(result){
        this.overview.set(result);
        this.updated.set(new Date());
      }
    });
  }

  refresh(){
    this.loading.set(true);
    this.failed.set(false);
    this.refreshes.next();
  }

}
