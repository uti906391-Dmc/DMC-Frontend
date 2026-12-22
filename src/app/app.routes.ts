import { Routes } from '@angular/router';
import { Login } from './common/components/login/login';
import { PageNotFound } from './components/page-not-found/page-not-found';
import { InSideInward } from './common/components/in-side-inward/in-side-inward';
import { OutSideInward } from './common/components/out-side-inward/out-side-inward';
import { DmcDashboard } from './common/components/dmc-dashboard/dmc-dashboard';
import { Outward } from './common/components/outward/outward';
import { AuthGuard } from './common/services/common/auth.guard';
import { User } from './common/components/user/user';
import { Reports } from './common/components/reports/reports';
import { Gatepass } from './common/components/gatepass/gatepass';
import { ExcelUpload } from './common/components/excel-upload/excel-upload';

export const routes: Routes = [
    {
        path: '',
        component: Login
    },
    
     {
        path: 'dashboard',
       component: DmcDashboard,
       canActivate: [AuthGuard]
    },
    {
        path:"dmcinsideinward",
        component:InSideInward,
        canActivate: [AuthGuard]
    },
    {
        path: "dmcoutsideinward",
        component:OutSideInward,
        canActivate: [AuthGuard]
    },
    {
        path: 'dmcgatepass',
        component: Gatepass,
        canActivate: [AuthGuard]
    },

    {
        path: 'outward',
        component: Outward,
        canActivate: [AuthGuard]
    },{
        path: 'user',
        component: User,
        canActivate: [AuthGuard]
    },
    {
        path: 'reports',
        component: Reports,
        canActivate: [AuthGuard]
    },
    {
  path: 'excel-upload',
  component: ExcelUpload,
  canActivate: [AuthGuard]
},
     {
        path: '404',
        component: PageNotFound
  },
  

  // Keep this LAST
  {
    path: '**',
    redirectTo: '404'
  }


];
