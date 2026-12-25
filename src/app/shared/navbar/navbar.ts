
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../core/services/auth';

@Component({
  selector: 'app-navbar',
  imports: [],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar {

  userName = 'Joel Samuel';
  userRole = 'Doctor';

  notificationsCount = 3;

  constructor(
    private auth: Auth,
    private router: Router
  ) {}

  logout(): void {
    this.auth.logout();

    this.router.navigateByUrl('/login', {
      replaceUrl: true
    });
  }
}
