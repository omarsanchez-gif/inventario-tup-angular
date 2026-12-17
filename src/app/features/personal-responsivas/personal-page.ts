import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { documentStates } from '../../../../functions/src/responsiva-confirmation';
import { AppPagination } from '../../shared/ui/pagination/app-pagination';
import { PersonalFacade } from './personal.facade';
@Component({
  selector: 'app-personal-responsivas',
  imports: [DatePipe, AppPagination],
  providers: [PersonalFacade],
  templateUrl: './personal-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:focus)': 'vm.refresh()' },
})
export class PersonalPageComponent {
  protected readonly vm = inject(PersonalFacade);
  protected readonly states = documentStates;
}
