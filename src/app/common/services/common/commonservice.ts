import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environments';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Commonservice {

  Api_Url = environment.apiUrl;
  constructor(private httpClient: HttpClient) { }

  GetInwardRecords(): Observable<any> {
    return this.httpClient.get<any>(`${this.Api_Url}/inward-records`,
      { headers: { 'Cache-Control': 'no-cache' } });
  }
  // OUTWARDS ============================
  SaveOutward(data: any) {
    return this.httpClient.post(`${this.Api_Url}/outward-Save`, data);
  }

  InsideOutwardUpdate(id: any, data: any) {
    return this.httpClient.put(`${this.Api_Url}/insideoutward-update/${id}`, data);
  }
  UpdateOutward(id: any, data: any) {
    return this.httpClient.put(`${this.Api_Url}/update-outward/${id}`, data);
  }
  // GetOutwardById(id: any) {
  //   return this.httpClient.get(`${this.Api_Url}/outward/${id}`);
  // }

  GetOutwardRecords() {
    return this.httpClient.get(`${this.Api_Url}/outward`);
  }

  GetInsideiwardRecords() {
    return this.httpClient.get(`${this.Api_Url}/InsideOutward-records`);
  }


  // OUT-SIDE INWARD ============================
  OutSideInward(formData: FormData) {
    return this.httpClient.post(`${this.Api_Url}/outside-inward/uploads`, formData);
  }

  UpdateOutSideInward(id: any, formData: FormData) {
    return this.httpClient.put(`${this.Api_Url}/update-outside-inward/${id}`, formData);
  }

  // deleteDocument(inwardId: number, documentTypeId: number) {
  //   return this.httpClient.delete(`${this.Api_Url}/delete-document/${inwardId}/${documentTypeId}`
  //   );
  // }
deleteDocument(inwardId: number, documentTypeId: number) {
  return this.httpClient.delete(`${environment.apiUrl}/delete-inward-document/${inwardId}/${documentTypeId}`
  );

}


  // User data  --------
  getUserData() {
    return this.httpClient.get(`${this.Api_Url}/users`);
  }

  SaveUser(data: any) {
    return this.httpClient.post(`${this.Api_Url}/create/users`, data);
  }

  UpdateUser(id: any, data: any) {
    return this.httpClient.put(`${this.Api_Url}/update/users/${id}`, data);
  }


  // DashBoard Data ------------


  GetOutsideInwardRecords(){
    return this.httpClient.get(`${this.Api_Url}/dashboard/total-out-side-inwards-count`)
  }

  GetTotalOutwardCount(){
    return this.httpClient.get(`${this.Api_Url}/dashboard/total-outward-count`)
  }
  GetTotalPendingOutwards(){
    return this.httpClient.get(`${this.Api_Url}/dashboard/total-pending-counts`)
  }

  GetTotalInsideInwardCount(){
    return this.httpClient.get(`${this.Api_Url}/dashboard/total-Inside-inward-counts`)
  }

// get master data

getDemaprtmentMaster(){
  return this.httpClient.get(`${this.Api_Url}/departments/master`)
}

getOfficeMaster(){
  return this.httpClient.get(`${this.Api_Url}/offices/master`)
}

getcourierMaster(){
  return this.httpClient.get(`${this.Api_Url}/couriers/master`)
}

// Auto suggestions

getSenderSuggestions(keyword: string) {
  return this.httpClient.get<any[]>(`${this.Api_Url}/outward/sender-suggestions?keyword=${keyword}`
  );
}

getReceiverSuggestions(keyword: string) {
  return this.httpClient.get<any[]>(`${this.Api_Url}/outward/receiver-suggestions?keyword=${keyword}`
  );
}

getInwardSenderSuggestions(keyword: string) {
  return this.httpClient.get<any[]>(
    `${this.Api_Url}/inward/sender-suggestions?keyword=${keyword}`
  );
}

getInwardReceiverSuggestions(keyword: string) {
  return this.httpClient.get<any[]>(
    `${this.Api_Url}/inward/receiver-suggestions?keyword=${keyword}`
  );
}

getDepartmentSuggestions(keyword: string) {
  return this.httpClient.get<any[]>(
    `${environment.apiUrl}/outward/department-suggestions?keyword=${keyword}`
  );
}

getInwardDepartmentSuggestions(keyword: string) {
  return this.httpClient.get<any[]>(
    `${this.Api_Url}/inward/department-suggestions?keyword=${keyword}`
  );
}
SaveExcelRows(rows: Record<string, any>[]) {
  return this.httpClient.post<any>(
    `${this.Api_Url}/excel-upload`,
    { rows, includeCategoryDetails: true }
  );
}

downloadTemplate(kind: 'inward' | 'outward') {
  return this.httpClient.get(this.Api_Url + '/import-template/' + kind, {responseType: 'blob'});
}

importWorkbook(kind: 'inward' | 'outward', file: File, mode: 'validate' | 'import', allowGenerate: boolean) {
  const formData = new FormData();
  formData.append('file', file, file.name);
  formData.append('mode', mode);
  formData.append('allowGenerate', String(allowGenerate));
  return this.httpClient.post<any>(
    `${this.Api_Url}/${kind}-import`,
    formData
  );
}

SaveInwardExcelRows(rows: Record<string, any>[]) {
  return this.httpClient.post<any>(
    `${this.Api_Url}/inward-excel-upload`,
    { rows }
  );
}

}
