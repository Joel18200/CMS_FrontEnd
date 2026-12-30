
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

  userName = '';
  userRole = '';

  notificationsCount = 3;

  constructor(
    private auth: Auth,
    private router: Router
  ) {
    const user = this.auth.getCurrentUser();

    if (user) {
      this.userName = `${user.first_name} ${user.last_name}`.trim() || user.username;
      this.userRole = user.role;
    }
  }

  logout(): void {
    this.auth.logout();

    this.router.navigateByUrl('/login', {
      replaceUrl: true
    });
  }
}
