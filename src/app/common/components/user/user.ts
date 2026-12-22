import { CommonModule } from '@angular/common';
import { AfterViewInit, ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Commonservice } from '../../services/common/commonservice';
import Swal from 'sweetalert2';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';

@Component({
  selector: 'app-user',
  imports: [CommonModule, ReactiveFormsModule, MatPaginatorModule, MatTableModule, MatPaginator],
  templateUrl: './user.html',
  styleUrl: './user.css',
})
export class User implements AfterViewInit {
  userForm!: FormGroup;
  OfficeMaster: any;
  roles = [
    { id: 1, name: 'ADMIN' },
    { id: 2, name: 'CLERK' },
    { id: 3, name: 'OFFICER' }
  ];

showPassword = false;
  constructor(private fb: FormBuilder, private commonService: Commonservice,private cdr: ChangeDetectorRef) {
    const now = new Date().toISOString().slice(0, 16);

    this.userForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      role_id: ['',],
      office_id: [''],
      password: ['', [Validators.required, Validators.minLength(6)]],
      // office: ['', Validators.required],
    });
  }
  ngOnInit() {
    this.getUserData();
    this.getOfficeMaster();
  }

  get name() {
    return this.userForm.get('name');
  }

  get email() {
    return this.userForm.get('email');
  }

  get roleId() {
    return this.userForm.get('role_id');
  }

  get officeId() {
    return this.userForm.get('office_id');
  }

  get password() {
    return this.userForm.get('password');
  }
togglePassword() {
  this.showPassword = !this.showPassword;
}
 getOfficeMaster() {
    this.commonService.getOfficeMaster().subscribe({
      next: (res: any) => {
        this.OfficeMaster = res.data;
        console.log(this.OfficeMaster);
      },
      error: (err: any) => {
        console.log(err);
      }
    });
  }


  displayedColumns: string[] = [
    'sno',
    'user_name',
    'user_email',
    'role_name',
    'office_id',
    'createdAt',
    'updatedAt',
     'actions'
  ];
  dataSource = new MatTableDataSource<any>();

  @ViewChild(MatPaginator)
  paginator!: MatPaginator;

  isEditMode = false;
  editUserId: number | null = null;

  getUserData() {
    this.commonService.getUserData().subscribe({
      next: (response:any) => {
        console.log('User data:', response);
        
        this.dataSource.data = response.data;
        this.dataSource.paginator = this.paginator;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error fetching user data:', error);
      }
    });

  }

editUser(user: any) {
  this.userForm.patchValue({
    name: user.user_name,
    email: user.user_email,
    role_id: user.role_id,
    office_id: user.office_id
  });
  this.editUserId = user.user_id;
  this.isEditMode = true;
  window.scrollTo(0, 0);
}


  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
  }

  onSubmit() {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    // const formValue = this.userForm.getRawValue();
    // formValue.updatedAt = new Date().toISOString().slice(0, 16);

     const payload = {
    name: this.userForm.get('name')?.value,
    email: this.userForm.get('email')?.value,
    role_id: this.userForm.get('role_id')?.value,
    office_id: this.userForm.get('office_id')?.value,
    password: this.userForm.get('password')?.value,
    outward_office_id: this.userForm.get('office_id')?.value,
    createdAt: this.isEditMode ? this.userForm.get('createdAt')?.value : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

    console.log('Form value:', payload);

    if (this.isEditMode && this.editUserId) {
      this.commonService.UpdateUser(this.editUserId, payload).subscribe({
        next: (response) => {
          console.log('User updated successfully:', response);
          Swal.fire({
            icon: 'success',
            title: 'Updated!',
            text: 'User updated successfully.',
            timer: 1800,
            showConfirmButton: false,
          });
          this.isEditMode = false;
          this.editUserId = null;
          this.clearForm();
          this.getUserData();
        },
        error: (error) => {
          console.error('Error updating user:', error);
          Swal.fire({
            icon: 'error',
            title: 'Update failed',
            text: error.error?.message || 'An error occurred while updating the user.',
          });
        }
      });
    } else {
      this.commonService.SaveUser(payload).subscribe({
        next: (response) => {

          console.log('User saved successfully:', response);
          Swal.fire({
            icon: 'success',
            title: 'Saved!',
            text: 'User form submitted successfully.',
            timer: 1800,
            showConfirmButton: false,
          });
          this.clearForm();
          this.getUserData();
        },
        error: (error) => {
          console.error('Error saving user:', error);
          Swal.fire({
            icon: 'error',
            title: 'Save failed',
            text: error.error?.message || 'An error occurred while saving the user.',
          });
        }
      });
    }
  }

  resetForm() {
    this.clearForm();
    this.isEditMode = false;
    this.editUserId = null;
  }

  clearForm() {
    this.userForm.reset({
      name: '',
      email: '',
      role_id: '',
      office_id: '',
      password: '',
    });
  }
}
