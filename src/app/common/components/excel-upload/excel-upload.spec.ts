import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ElementRef } from '@angular/core';
import { Subject } from 'rxjs';
import Swal from 'sweetalert2';
import { Commonservice } from '../../services/common/commonservice';
import { ExcelUpload } from './excel-upload';

describe('ExcelUpload', () => {
  let component: ExcelUpload;
  let fixture: ComponentFixture<ExcelUpload>;
  let importWorkbook: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    importWorkbook = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ExcelUpload],
      providers: [{ provide: Commonservice, useValue: { importWorkbook } }]
    }).compileComponents();

    fixture = TestBed.createComponent(ExcelUpload);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => vi.restoreAllMocks());

  it('clears validation and file on register change', () => {
    component.file = new File(['data'], 'test.xlsx');
    component.allowGenerate = true;
    component.result = { mode: 'validate', message: 'OK' };
    component.reset('inward');
    expect(component.kind).toBe('inward');
    expect(component.file).toBeNull();
    expect(component.result).toBeNull();
    expect(component.allowGenerate).toBe(false);
  });

  it('rejects invalid or empty workbooks', () => {
    for (const file of [new File(['x'], 'data.xls'), new File([], 'data.xlsx')]) {
      component.select({ files: [file] } as unknown as HTMLInputElement);
      expect(component.file).toBeNull();
      expect(component.result?.message).toContain('.xlsx');
    }
  });

  it('blocks unvalidated imports', async () => {
    component.file = new File(['data'], 'test.xlsx');
    await component.submit('import');
    expect(component.busy).toBe(false);
  });

  it('invalidates a prior check when selecting a different file', () => {
    component.result = { mode:'validate',message:'OK' };
    const file = new File(['data'], 'valid.xlsx');
    component.select({files:[file]} as unknown as HTMLInputElement);
    expect(component.file).toBe(file);
    expect(component.result).toBeNull();
  });

  it('removes the selected workbook and clears the input and prior result', () => {
    const input = {value: 'selected.xlsx'} as HTMLInputElement;
    component.picker = new ElementRef(input);
    component.file = new File(['data'], 'selected.xlsx');
    component.result = {mode: 'validate', message: 'OK'};

    component.removeFile();

    expect(component.file).toBeNull();
    expect(component.result).toBeNull();
    expect(input.value).toBe('');
  });

  it('keeps the loader active until validation responds', async () => {
    const response = new Subject<{mode: 'validate'; message: string}>();
    importWorkbook.mockReturnValue(response);
    component.file = new File(['data'], 'valid.xlsx');

    await component.submit('validate');
    expect(component.processingMode).toBe('validate');
    expect(component.busy).toBe(true);

    response.next({mode: 'validate', message: 'OK'});
    response.complete();
    expect(component.processingMode).toBeNull();
    expect(component.busy).toBe(false);
  });

  it('hides the loader when validation fails', async () => {
    const response = new Subject<{mode: 'validate'; message: string}>();
    importWorkbook.mockReturnValue(response);
    component.file = new File(['data'], 'valid.xlsx');

    await component.submit('validate');
    response.error({error: {message: 'Request failed'}});

    expect(component.processingMode).toBeNull();
    expect(component.busy).toBe(false);
    expect(component.result?.message).toBe('Request failed');
  });

  it('reports a successful import and clears the selected workbook fields', async () => {
    const alert = vi.spyOn(Swal, 'fire').mockResolvedValue({
      isConfirmed: true, isDenied: false, isDismissed: false, value: true
    });
    const response = new Subject<{mode: 'import'; message: string}>();
    importWorkbook.mockReturnValue(response);
    const input = {value: 'selected.xlsx'} as HTMLInputElement;
    component.picker = new ElementRef(input);
    component.file = new File(['data'], 'selected.xlsx');
    component.allowGenerate = true;
    component.result = {mode: 'validate', message: 'Validated'};

    await component.submit('import');
    response.next({mode: 'import', message: 'Records saved'});
    response.complete();

    expect(component.file).toBeNull();
    expect(component.allowGenerate).toBe(false);
    expect(input.value).toBe('');
    expect(component.result?.message).toBe('Records saved');
    expect(alert).toHaveBeenLastCalledWith({
      title: 'Import successful',
      text: 'Records saved',
      icon: 'success'
    });
  });

  it('shows the backend error message for a failed import', async () => {
    const alert = vi.spyOn(Swal, 'fire').mockResolvedValue({
      isConfirmed: true, isDenied: false, isDismissed: false, value: true
    });
    const response = new Subject<{mode: 'import'; message: string}>();
    importWorkbook.mockReturnValue(response);
    component.file = new File(['data'], 'selected.xlsx');
    component.result = {mode: 'validate', message: 'Validated'};

    await component.submit('import');
    response.error({error: {message: 'Save failed'}});

    expect(component.result?.message).toBe('Save failed');
    expect(alert).toHaveBeenLastCalledWith('Import failed', 'Save failed', 'error');
  });

  it('accepts one dropped workbook and requires validation again',()=>{
    const file=new File(['data'],'register.xlsx');
    const drop=(files:File[])=>component.drop({preventDefault(){},dataTransfer:{files}} as unknown as DragEvent);
    component.result={mode:'validate',message:'OK'};
    drop([file]);
    expect(component.file).toBe(file);
    expect(component.result).toBeNull();
    drop([file,file]);
    expect(component.file).toBeNull();
    expect(component.result?.message).toContain('one workbook');
  });
});
