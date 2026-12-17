import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { ErrorHandlingService } from '../services/errors/error-handling.service';
import { NotFoundComponent } from './not-found.component';

describe('NotFoundComponent', () => {
  let component: NotFoundComponent;
  let fixture: ComponentFixture<NotFoundComponent>;
  let errorService: ErrorHandlingService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [NotFoundComponent],
      providers: [
        ErrorHandlingService,
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({})),
            queryParamMap: of(convertToParamMap({})),
            data: of({}),
          },
        },
      ],
    }).compileComponents();

    errorService = TestBed.inject(ErrorHandlingService);
    errorService.clearLastError();
    fixture = TestBed.createComponent(NotFoundComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create with default 404 error', () => {
    expect(component).toBeTruthy();
    expect(component.errorInfo.code).toBe('404');
    expect(component.errorInfo.signification).toBeTruthy();
    expect(component.errorInfo.suggestion).toBeTruthy();
  });

  it('should resolve data, form and database error codes', () => {
    expect(errorService.resolveError('DATA_NOT_FOUND').code).toBe('BD-404');
    expect(errorService.resolveError('FORM_ERROR').code).toBe('FORM');
    expect(errorService.resolveError('DB_EMPTY').code).toBe('BD-VIDE');
    expect(errorService.resolveError('DB_OVERLOAD').code).toBe('503');
  });
});
