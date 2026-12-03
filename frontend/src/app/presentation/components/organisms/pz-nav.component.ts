import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AccionUi, accionesParaRol, rutaPanelPorRol } from '../../../domain/auth/permisos';
import { AuthSessionStore } from '../../../infrastructure/auth/auth-session.store';
import { UiButtonComponent } from '../atoms/ui-button.component';
import { PzMarcaPiedrazulComponent } from '../atoms/pz-marca-piedrazul.component';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

interface EnlaceNav {
  readonly accion: AccionUi;
  readonly ruta: string;
  readonly texto: string;
  readonly descripcion: string;
}

@Component({
  selector: 'pz-nav',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, UiButtonComponent, PzMarcaPiedrazulComponent],
  template: `
    @if (visible()) {
      <header class="pz-nav">
        <div class="pz-nav__interior">
          <div class="pz-nav__marca">
            <pz-marca-piedrazul
              variante="nav"
              [enlace]="rutaInicio()"
              [subtitulo]="etiquetaRol()"
            />
          </div>

          <button
            type="button"
            class="pz-nav__menu-btn"
            [attr.aria-expanded]="menuAbierto()"
            aria-controls="pz-nav-enlaces"
            (click)="alternarMenu()"
          >
            {{ menuAbierto() ? 'Cerrar' : 'Menú' }}
          </button>

          <nav
            id="pz-nav-enlaces"
            class="pz-nav__enlaces"
            [class.pz-nav__enlaces--abierto]="menuAbierto()"
            aria-label="Secciones principales"
          >
            @for (enlace of enlacesVisibles(); track enlace.ruta) {
              <a
                [routerLink]="enlace.ruta"
                routerLinkActive="pz-nav__enlace--activo"
                [routerLinkActiveOptions]="{ exact: enlace.ruta.startsWith('/panel') }"
                [title]="enlace.descripcion"
                class="pz-nav__enlace"
                (click)="cerrarMenu()"
              >
                {{ enlace.texto }}
              </a>
            }
          </nav>

          <div class="pz-nav__sesion">
            <span class="pz-nav__usuario" [title]="username()">{{ username() }}</span>
            <ui-button variante="fantasma" tamano="sm" (pulsado)="cerrar()">Salir</ui-button>
          </div>
        </div>
      </header>
    }
  `,
  styles: [
    `
      .pz-nav {
        position: sticky;
        top: 0;
        z-index: 40;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(10px);
        border-bottom: var(--pz-borde);
        box-shadow: var(--pz-sombra-sm);
      }

      .pz-nav__interior {
        max-width: var(--pz-ancho-contenido);
        margin: 0 auto;
        padding: var(--pz-esp-3) clamp(var(--pz-esp-3), 3vw, var(--pz-esp-4));
        display: grid;
        grid-template-columns: auto 1fr auto;
        align-items: center;
        gap: var(--pz-esp-4);
      }

      .pz-nav__marca {
        min-width: 0;
      }

      .pz-nav__menu-btn {
        display: none;
        justify-self: end;
        align-items: center;
        min-height: 2.4rem;
        padding: var(--pz-esp-2) var(--pz-esp-3);
        border: 1px solid var(--pz-gris-300);
        border-radius: var(--pz-radio);
        background: var(--pz-blanco);
        color: var(--pz-azul-900);
        font: inherit;
        font-size: var(--pz-texto-sm);
        font-weight: 700;
        cursor: pointer;
      }

      .pz-nav__menu-btn:hover {
        border-color: var(--pz-azul-300);
        background: var(--pz-azul-50);
      }

      .pz-nav__enlaces {
        display: flex;
        flex-wrap: wrap;
        gap: var(--pz-esp-1);
        justify-content: center;
        min-width: 0;
      }

      .pz-nav__enlace {
        display: inline-flex;
        align-items: center;
        padding: 0.45rem 0.7rem;
        border-radius: var(--pz-radio);
        text-decoration: none;
        color: var(--pz-gris-700);
        font-size: var(--pz-texto-sm);
        font-weight: 600;
        white-space: nowrap;
        transition: background var(--pz-transicion), color var(--pz-transicion);
      }

      .pz-nav__enlace:hover {
        background: var(--pz-azul-50);
        color: var(--pz-azul-700);
      }

      .pz-nav__enlace--activo {
        background: var(--pz-azul-100);
        color: var(--pz-azul-900);
      }

      .pz-nav__sesion {
        display: flex;
        align-items: center;
        gap: var(--pz-esp-2);
        justify-self: end;
      }

      .pz-nav__usuario {
        max-width: 9rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: var(--pz-texto-sm);
        color: var(--pz-gris-700);
        font-weight: 600;
      }

      @media (max-width: 767px) {
        .pz-nav__interior {
          grid-template-columns: 1fr auto;
          grid-template-areas:
            'marca menu'
            'enlaces enlaces'
            'sesion sesion';
          gap: var(--pz-esp-3);
        }

        .pz-nav__marca {
          grid-area: marca;
        }

        .pz-nav__menu-btn {
          display: inline-flex;
          grid-area: menu;
        }

        .pz-nav__enlaces {
          grid-area: enlaces;
          display: none;
          flex-direction: column;
          align-items: stretch;
          gap: var(--pz-esp-1);
          padding: var(--pz-esp-2);
          border: var(--pz-borde);
          border-radius: var(--pz-radio-lg);
          background: var(--pz-blanco);
          box-shadow: var(--pz-sombra-sm);
        }

        .pz-nav__enlaces--abierto {
          display: flex;
        }

        .pz-nav__enlace {
          width: 100%;
          padding: 0.7rem 0.85rem;
        }

        .pz-nav__sesion {
          grid-area: sesion;
          justify-content: space-between;
          width: 100%;
          padding-top: var(--pz-esp-1);
          border-top: 1px solid var(--pz-gris-200);
        }

        .pz-nav__usuario {
          max-width: none;
        }
      }

      @media (min-width: 768px) and (max-width: 1023px) {
        .pz-nav__interior {
          grid-template-columns: auto 1fr;
          grid-template-areas:
            'marca sesion'
            'enlaces enlaces';
        }

        .pz-nav__marca {
          grid-area: marca;
        }

        .pz-nav__enlaces {
          grid-area: enlaces;
          justify-content: flex-start;
        }

        .pz-nav__sesion {
          grid-area: sesion;
        }
      }
    `,
  ],
})
export class PzNavComponent {
  private readonly sesion = inject(AuthSessionStore);
  private readonly router = inject(Router);

  readonly visible = this.sesion.autenticado;
  readonly username = this.sesion.username;
  readonly menuAbierto = signal(false);

  private readonly catalogo: readonly EnlaceNav[] = [
    { accion: 'panel', ruta: '/panel', texto: 'Panel', descripcion: 'Inicio de tu rol' },
    { accion: 'agenda', ruta: '/agenda', texto: 'Agenda', descripcion: 'Citas del día' },
    { accion: 'agendar', ruta: '/agendar', texto: 'Agendar', descripcion: 'Reservar franja' },
    { accion: 'calendario', ruta: '/calendario', texto: 'Calendario', descripcion: 'Vista calendario' },
    { accion: 'configuracion', ruta: '/configuracion', texto: 'Configuración', descripcion: 'Horarios' },
    { accion: 'historial', ruta: '/historial', texto: 'Historial', descripcion: 'Consultas' },
    { accion: 'reporte', ruta: '/reporte', texto: 'Reporte', descripcion: 'Citas del año por médico' },
    {
      accion: 'citas-cedula',
      ruta: '/citas-por-cedula',
      texto: 'Por cédula',
      descripcion: 'Historial de citas por documento',
    },
    { accion: 'personas', ruta: '/personas', texto: 'Personas', descripcion: 'Catálogo' },
  ];

  readonly enlacesVisibles = computed(() => {
    const permitidas = new Set(accionesParaRol(this.sesion.rol()));
    const rol = this.sesion.rol();
    return this.catalogo
      .filter((e) => permitidas.has(e.accion))
      .map((e) =>
        e.accion === 'panel' && rol
          ? { ...e, ruta: rutaPanelPorRol(rol) }
          : e
      );
  });

  constructor() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => this.cerrarMenu());
  }

  @HostListener('window:resize')
  onResize(): void {
    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      this.cerrarMenu();
    }
  }

  etiquetaRol(): string {
    return this.sesion.rol() ?? 'Sesión';
  }

  rutaInicio(): string {
    const rol = this.sesion.rol();
    return rol ? rutaPanelPorRol(rol) : '/';
  }

  alternarMenu(): void {
    this.menuAbierto.update((v) => !v);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  cerrar(): void {
    this.cerrarMenu();
    this.sesion.cerrarSesion();
    void this.router.navigateByUrl('/');
  }
}
