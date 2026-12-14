import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: false,
})
export class ProfilePage implements OnInit {

  owner = {
    name: 'Ibu Marni',
    role: 'Owner Toko Sembako Bu Marni',
    phone: '0812-3456-7890',
    email: 'tokobumarni.sby@gmail.com',
    address: 'Jl. Ngagel Jaya Selatan No. 45 & Jl. Raya Rungkut Madya No. 88, Surabaya',
    joinDate: '-',
    photoUrl: 'assets/images/profile-pic.png'
  };

  constructor() { }

  ngOnInit() {
  }
}

