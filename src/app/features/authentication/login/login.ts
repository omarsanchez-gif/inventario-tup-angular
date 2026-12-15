import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ActivatedRoute } from '@angular/router';
import { AuthFacade } from '../../../core/auth/auth.facade';

@Component({
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  protected readonly auth = inject(AuthFacade);

  private readonly route = inject(ActivatedRoute);
  protected login(): void {
    void this.auth.login(this.route.snapshot.queryParamMap.get('invitacion'));
  }
}
