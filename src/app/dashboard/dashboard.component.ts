import { Component, OnInit, AfterViewInit, OnDestroy, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import Chart from 'chart.js/auto';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  standalone: true,
  imports: [CommonModule, MatIconModule, MatCardModule, HttpClientModule]
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {

  presence = false;
  rpm = 0;
  distance = 0;
  bpm = 0;
  hrv = 0;
  bpmFlag = 'NORMAL';

  respChart!: Chart;
  heartChart!: Chart;

  intervalId: any;

  @ViewChild('respCanvas') respCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('heartCanvas') heartCanvas!: ElementRef<HTMLCanvasElement>;

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef) {}

  ngOnInit() {}

  ngAfterViewInit() {
    this.createCharts();

    this.intervalId = setInterval(() => {
      this.fetch();
    }, 120);
  }

  ngOnDestroy() {
    clearInterval(this.intervalId);
  }

  get isBpmAbnormal(): boolean {
    return this.bpmFlag === 'HIGH' || this.bpmFlag === 'LOW';
  }

  get isRespAbnormal(): boolean {
    return this.rpm < 12 || this.rpm > 20;
  }

  createCharts() {
    const r = this.respCanvas.nativeElement.getContext('2d');
    const h = this.heartCanvas.nativeElement.getContext('2d');

    if (!r || !h) return;

    this.respChart = new Chart(r, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'Respiration waveform',
          data: [],
          borderColor: '#0d47a1',
          borderWidth: 3,
          pointRadius: 0,
          tension: 0.25
        }]
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: {
              color: '#111',
              font: { size: 20 }
            }
          }
        },
        scales: {
          y: {
            ticks: {
              color: '#111',
              font: { size: 20 }
            }
          },
          x: { display: false }
        }
      }
    });

    this.heartChart = new Chart(h, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'Heart ECG',
          data: [],
          borderColor: 'red',
          borderWidth: 3,
          pointRadius: 0,
          tension: 0.1
        }]
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: {
              color: '#111',
              font: { size: 20 }
            }
          }
        },
        scales: {
          y: {
            ticks: {
              color: '#111',
              font: { size: 20 }
            }
          },
          x: { display: false }
        }
      }
    });
  }

  fetch() {
    this.http.get<any>('http://10.10.9.151:5000/radar')
      .subscribe(d => {
        this.presence = d.presence;
        this.rpm = Math.round(d.rpm || 0);
        this.distance = d.distance;
        this.bpm = Math.round(d.bpm || 0);
        this.hrv = d.hrv || 0;
        this.bpmFlag = d.bpm_flag || 'NORMAL';

        const resp = d.respiration_wave || [];
        const heart = (d.heart_wave || []).map((v: number) => v * 4);

        if (this.respChart) {
          this.respChart.data.labels = Array.from({ length: resp.length }, (_, i: number) => i);
          this.respChart.data.datasets[0].data = resp;

          const rMin = Math.min(...resp, -0.05);
          const rMax = Math.max(...resp, 0.05);

          const yScale = this.respChart.options.scales?.['y'] as any;

          if (yScale) {
            yScale.min = rMin - 0.005;
            yScale.max = rMax + 0.005;
          }

          this.respChart.update('none');
        }

        if (this.heartChart) {
          this.heartChart.data.labels = Array.from({ length: heart.length }, (_, i: number) => i);
          this.heartChart.data.datasets[0].data = heart;

          const hMin = Math.min(...heart, -0.05);
          const hMax = Math.max(...heart, 0.05);

          const heartYScale = this.heartChart.options.scales?.['y'] as any;

          if (heartYScale) {
            heartYScale.min = hMin - 0.01;
            heartYScale.max = hMax + 0.01;
          }

          this.heartChart.update('none');
        }

        this.cdr.detectChanges();
      });
  }
}