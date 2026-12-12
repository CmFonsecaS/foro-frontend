import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, Observable, of, switchMap } from 'rxjs';

import { DetallePublicacion } from '../../core/models/modelos';
import { Cargando } from '../../shared/cargando';
import { PluralPipe } from '../../shared/plural.pipe';
import { AuthService } from '../../core/services/auth.service';
import { ForoService } from '../../core/services/foro.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { sinSoloEspacios } from '../../core/validators/validadores';
import { ConfirmacionService } from '../../shared/confirmacion.service';
import { ErrorCampo } from '../../shared/error-campo';

@Component({
  selector: 'app-detalle-tema',
  imports: [Cargando, PluralPipe, RouterLink, DatePipe, ReactiveFormsModule, ErrorCampo],
  template: `
    @if (publicacion(); as p) {
        <section class="container py-4">
          <nav aria-label="breadcrumb">
            <ol class="breadcrumb">
              <li class="breadcrumb-item"><a routerLink="/">Inicio</a></li>
              <li class="breadcrumb-item"><a [routerLink]="['/categorias', p.idCategoria]">{{ p.categoria }}</a></li>
              <li class="breadcrumb-item active text-truncate" aria-current="page">{{ p.titulo }}</li>
            </ol>
          </nav>

          <div class="row g-4">
            <div class="col-12 col-lg-8">
              @if (p.estado === 'BANEADO') {
                <div class="alert alert-danger"><i class="bi bi-slash-circle me-1"></i><strong>Tema baneado.</strong> Incumple las normas del foro y no es visible para la comunidad.</div>
              }

              <article class="card shadow-sm mb-4" [style.--color-cat]="p.colorCategoria">
                <div class="franja-categoria"></div>
                <div class="card-body p-4">
                  <span class="badge rounded-pill insignia-categoria mb-2"><i class="bi me-1" [class]="p.iconoCategoria"></i>{{ p.categoria }}</span>
                  <h1 class="h3 fw-bold">{{ p.titulo }}</h1>
                  <div class="d-flex flex-wrap align-items-center gap-2 small text-body-secondary mb-3">
                    <span class="avatar avatar-sm">{{ p.autor.charAt(0) }}</span>
                    <strong class="text-body">{{ p.autor }}</strong>
                    <span>· {{ p.fechaCreacion | date: 'd MMM y, HH:mm' }}</span>
                  </div>
                  <p class="contenido-tema">{{ p.contenido }}</p>
                </div>
                @if (esAutor() || auth.puedeModerar()) {
                  <div class="card-footer bg-transparent d-flex flex-wrap gap-2 justify-content-end">
                    @if (esAutor() && p.estado === 'ACTIVO') {
                      <a class="btn btn-sm btn-outline-primary" [routerLink]="['/temas', p.id, 'editar']"><i class="bi bi-pencil me-1"></i>Editar</a>
                    }
                    @if (esAutor() || auth.esAdmin()) {
                      <button class="btn btn-sm btn-outline-danger" type="button" (click)="eliminarTema()"><i class="bi bi-trash me-1"></i>Eliminar</button>
                    }
                    @if (auth.puedeModerar()) {
                      @if (p.estado === 'ACTIVO') {
                        <button class="btn btn-sm btn-warning" type="button" (click)="banearTema()"><i class="bi bi-slash-circle me-1"></i>Banear tema</button>
                      } @else {
                        <button class="btn btn-sm btn-success" type="button" (click)="reactivarTema()"><i class="bi bi-arrow-counterclockwise me-1"></i>Reactivar</button>
                      }
                    }
                  </div>
                }
              </article>

              <!-- Comentarios -->
              <h2 class="h5 mb-3"><i class="bi bi-chat-dots me-2"></i>Comentarios ({{ comentarios().length }})</h2>

              @for (c of comentarios(); track c.id) {
                <div class="card mb-2 comentario" [class.border-danger]="c.estado === 'BANEADO'">
                  <div class="card-body py-3">
                    <div class="d-flex flex-wrap align-items-center gap-2 small mb-1">
                      <span class="avatar avatar-sm">{{ c.autor.charAt(0) }}</span>
                      <strong>{{ c.autor }}</strong>
                      <span class="text-body-secondary">· {{ c.fechaCreacion | date: 'd MMM y, HH:mm' }}</span>
                      @if (c.estado === 'BANEADO') { <span class="badge text-bg-danger">Baneado</span> }
                      <div class="ms-auto d-flex gap-1">
                        @if (auth.puedeModerar()) {
                          @if (c.estado === 'ACTIVO') {
                            <button class="btn btn-sm btn-link text-warning p-0" type="button" title="Banear comentario" aria-label="Banear comentario" (click)="banearComentario(c.id)"><i class="bi bi-slash-circle"></i></button>
                          } @else {
                            <button class="btn btn-sm btn-link text-success p-0" type="button" title="Reactivar comentario" aria-label="Reactivar comentario" (click)="reactivarComentario(c.id)"><i class="bi bi-arrow-counterclockwise"></i></button>
                          }
                        }
                        @if (c.idUsuario === auth.usuarioActual()?.id || auth.esAdmin()) {
                          <button class="btn btn-sm btn-link text-danger p-0 ms-2" type="button" title="Eliminar comentario" aria-label="Eliminar comentario" (click)="eliminarComentario(c.id)"><i class="bi bi-trash"></i></button>
                        }
                      </div>
                    </div>
                    <p class="mb-0">{{ c.contenido }}</p>
                  </div>
                </div>
              } @empty {
                <p class="text-body-secondary">Aún no hay comentarios. ¡Sé el primero en opinar!</p>
              }

              <!-- Nuevo comentario -->
              @if (p.estado === 'ACTIVO') {
                @if (auth.autenticado()) {
                  <form class="card shadow-sm mt-3" [formGroup]="form" (ngSubmit)="comentar()" novalidate>
                    <div class="card-body">
                      <label for="comentario" class="form-label fw-semibold">Escribe un comentario</label>
                      <textarea id="comentario" class="form-control" rows="3" formControlName="contenido" required minlength="2" maxlength="1000"
                        placeholder="Aporta a la conversación con respeto"
                        [class.is-invalid]="form.controls.contenido.invalid && form.controls.contenido.touched"></textarea>
                      <div class="d-flex justify-content-between">
                        <app-error-campo [control]="form.controls.contenido" etiqueta="El comentario" />
                        <small class="text-body-secondary ms-auto">{{ largo() }}/1000</small>
                      </div>
                      <div class="text-end mt-2">
                        <button class="btn btn-primario" type="submit" [disabled]="enviando()"><i class="bi bi-send me-1"></i>Comentar</button>
                      </div>
                    </div>
                  </form>
                } @else {
                  <div class="alert alert-secondary mt-3">
                    <a routerLink="/login" [queryParams]="{ volver: '/temas/' + p.id }">Inicia sesión</a> o
                    <a routerLink="/registro">regístrate</a> para comentar.
                  </div>
                }
              }
            </div>

            <!-- Lateral -->
            <aside class="col-12 col-lg-4">
              <div class="card shadow-sm mb-3">
                <div class="card-body">
                  <h2 class="h6 fw-bold">Sobre el autor</h2>
                  <div class="d-flex align-items-center gap-2">
                    <span class="avatar">{{ p.autor.charAt(0) }}</span>
                    <div>
                      <div class="fw-semibold">{{ p.autor }}</div>
                      <div class="small text-body-secondary">{{ temasDelAutor() | plural: 'tema publicado' : 'temas publicados' }}</div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="card shadow-sm">
                <div class="card-body">
                  <h2 class="h6 fw-bold">Más en {{ p.categoria }}</h2>
                  <ul class="list-unstyled mb-0">
                    @for (r of relacionados(); track r.id) {
                      <li class="py-1 border-bottom"><a [routerLink]="['/temas', r.id]" class="small">{{ r.titulo }}</a></li>
                    } @empty {
                      <li class="small text-body-secondary">No hay otros temas en esta categoría.</li>
                    }
                  </ul>
                </div>
              </div>
            </aside>
          </div>
        </section>
    } @else if (cargando()) {
      <app-cargando />
    } @else {
      <section class="container py-5 text-center">
        <h1 class="h3">Tema no disponible</h1>
        <p class="text-body-secondary">No existe o fue retirado por incumplir las normas del foro.</p>
        <a routerLink="/buscar" class="btn btn-primario mt-2">Buscar temas</a>
      </section>
    }
  `,
})
export class DetalleTema implements OnInit {
  /** Parámetro :id de la ruta (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly auth = inject(AuthService);
  private readonly foro = inject(ForoService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly notificaciones = inject(NotificacionService);
  private readonly confirmacion = inject(ConfirmacionService);

  private readonly recarga = signal(0);
  private readonly detalle = signal<DetallePublicacion | null>(null);
  protected readonly cargando = signal(true);
  protected readonly enviando = signal(false);

  protected readonly publicacion = computed(() => this.detalle()?.publicacion);
  protected readonly comentarios = computed(() => this.detalle()?.comentarios ?? []);
  protected readonly esAutor = computed(() => {
    const usuario = this.auth.usuarioActual();
    return usuario !== null && this.publicacion()?.idUsuario === usuario.id;
  });

  protected readonly temasDelAutor = computed(
    () => this.foro.publicacionesActivas().filter((p) => p.idUsuario === this.publicacion()?.idUsuario).length,
  );
  protected readonly relacionados = computed(() =>
    this.foro
      .publicacionesActivas()
      .filter((r) => r.idCategoria === this.publicacion()?.idCategoria && r.id !== this.publicacion()?.id)
      .slice(0, 5),
  );

  protected readonly form = this.fb.nonNullable.group({
    contenido: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(1000), sinSoloEspacios()]],
  });
  private readonly texto = toSignal(this.form.controls.contenido.valueChanges, { initialValue: '' });
  protected readonly largo = computed(() => this.texto().length);

  constructor() {
    // Vuelve a consultar el tema cuando cambia la ruta o tras una acción sobre él
    toObservable(computed(() => ({ id: Number(this.id()), vez: this.recarga() })))
      .pipe(
        switchMap(({ id }) =>
          this.foro.verTema(id).pipe(
            catchError((error) => {
              this.notificaciones.errorApi(error);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((detalle) => {
        this.detalle.set(detalle);
        this.cargando.set(false);
      });
  }

  ngOnInit(): void {
    this.foro.cargarPortada().subscribe({ error: (error) => this.notificaciones.errorApi(error) });
  }

  protected comentar(): void {
    const p = this.publicacion();
    if (!p) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.foro
      .comentar(p.id, this.form.getRawValue().contenido)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => {
          this.form.reset();
          this.recargar();
          this.notificaciones.exito('Tu comentario fue publicado.');
        },
        error: (error) => this.notificaciones.errorApi(error),
      });
  }

  protected async eliminarTema(): Promise<void> {
    const p = this.publicacion();
    if (!p) return;
    const aceptado = await this.confirmacion.confirmar({
      titulo: 'Eliminar tema',
      mensaje: `¿Eliminar "${p.titulo}" y todos sus comentarios? Esta acción no se puede deshacer.`,
      textoAceptar: 'Eliminar',
    });
    if (aceptado) {
      this.foro.eliminarPublicacion(p.id).subscribe({
        next: () => {
          this.notificaciones.exito('El tema fue eliminado.');
          void this.router.navigate([this.esAutor() ? '/mis-publicaciones' : '/']);
        },
        error: (error) => this.notificaciones.errorApi(error),
      });
    }
  }

  protected async banearTema(): Promise<void> {
    const p = this.publicacion();
    if (!p) return;
    const aceptado = await this.confirmacion.confirmar({
      titulo: 'Banear tema',
      mensaje: `El tema "${p.titulo}" dejará de ser visible para la comunidad.`,
      textoAceptar: 'Banear',
      claseAceptar: 'btn-warning',
    });
    if (aceptado) {
      this.ejecutar(this.foro.moderarPublicacion(p.id, 'BANEADO'), 'El tema fue baneado.');
    }
  }

  protected reactivarTema(): void {
    const p = this.publicacion();
    if (!p) return;
    this.ejecutar(this.foro.moderarPublicacion(p.id, 'ACTIVO'), 'El tema vuelve a estar visible.');
  }

  protected async banearComentario(id: number): Promise<void> {
    const aceptado = await this.confirmacion.confirmar({
      titulo: 'Banear comentario',
      mensaje: 'El comentario dejará de mostrarse a la comunidad.',
      textoAceptar: 'Banear',
      claseAceptar: 'btn-warning',
    });
    if (aceptado) {
      this.ejecutar(this.foro.moderarComentario(id, 'BANEADO'), 'El comentario fue baneado.');
    }
  }

  protected reactivarComentario(id: number): void {
    this.ejecutar(this.foro.moderarComentario(id, 'ACTIVO'), 'El comentario vuelve a estar visible.');
  }

  protected async eliminarComentario(id: number): Promise<void> {
    const aceptado = await this.confirmacion.confirmar({
      titulo: 'Eliminar comentario',
      mensaje: '¿Seguro que deseas eliminar este comentario?',
      textoAceptar: 'Eliminar',
    });
    if (aceptado) {
      this.ejecutar(this.foro.eliminarComentario(id), 'Comentario eliminado.');
    }
  }

  /** Ejecuta una acción, informa el resultado y actualiza el tema. */
  private ejecutar(accion: Observable<unknown>, mensaje: string): void {
    accion.subscribe({
      next: () => {
        this.notificaciones.exito(mensaje);
        this.recargar();
      },
      error: (error) => this.notificaciones.errorApi(error),
    });
  }

  private recargar(): void {
    this.recarga.update((vez) => vez + 1);
  }
}
