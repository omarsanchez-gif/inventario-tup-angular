import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { documentStates } from '../../../../functions/src/responsiva-confirmation';
import { AppIcon } from '../../shared/ui/icon/app-icon';
import { AppPagination } from '../../shared/ui/pagination/app-pagination';
import { PersonalFacade } from './personal.facade';
@Component({
  selector: 'app-personal-responsivas',
  imports: [DatePipe, AppIcon, AppPagination],
  providers: [PersonalFacade],
  templateUrl: './personal-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:focus)': 'vm.refresh()' },
})
export class PersonalPageComponent {
  protected readonly vm = inject(PersonalFacade);
  protected readonly states = documentStates;
}
