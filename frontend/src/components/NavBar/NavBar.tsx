// Detecta se está em dispositivo mobile
function isMobileDevice() {
    return (
        typeof window !== 'undefined' &&
        /Mobi|Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(
            window.navigator.userAgent,
        )
    );
}
// frontend\src\components\NavBar.tsx
import React, { useState, useRef, useEffect } from 'react';
import { AboutModal } from '../AboutModal/AboutModal';
import { SessionExpiredModal } from '../SessionExpiredModal/SessionExpiredModal';
import { API_BASE } from '../../config/api';
import { openClientForm } from '../../utils/openClientForm';
type VerifyResponse = {
    access?: string;
    refresh?: string;
    professional?: ProfessionalBasic;
    message?: string;
};
type TokenResponse = VerifyResponse;
import type { Professional as ProfessionalBasic } from '../../types/models';
import styles from './NavBar.module.css';
import { AgendaSettingsModal } from '../AgendaSettingsModal/AgendaSettingsModal';
// formatTime removido: não exibimos mais relógio no header
import { AppModal } from '../Modal/Modal';
import '../../styles/modal-message.css';
import { isTokenExpired } from '../../utils/jwt';
import { emit, on } from '../../events/bus';
import {
    clearStoredAuth,
    dispatchLogout,
    hasActiveSession,
    getAccessToken,
} from '../../utils/auth/session';
import { useNavigate } from 'react-router-dom';

type LocalBootstrapResponse = {
    access?: string;
    refresh?: string;
    professional?: ProfessionalBasic;
    local_mode?: boolean;
};

interface NavBarProps {
    openNewClientModal?: () => void;
    selectedClientId?: number | null;
    agendaOpeners?: {
        openWeekly: (date?: Date) => void | Promise<void>;
    };
}

export const NavBar: React.FC<NavBarProps> = ({
    openNewClientModal,
    selectedClientId,
    agendaOpeners,
}) => {
    const navigate = useNavigate();
    const navBarRef = useRef<HTMLDivElement | null>(null);
    // Viewport listener removido (usado apenas pelo relógio)
    const [loginEmail, setLoginEmail] = useState<string>(
        () => localStorage.getItem('lastLoginEmail') ?? '',
    );
    const [loginPassword, setLoginPassword] = useState('');
    const [loadingOtp, setLoadingOtp] = useState(false);
    const [localBootstrapping, setLocalBootstrapping] = useState(false);
    const [localSimpleAuth, setLocalSimpleAuth] = useState<boolean>(() => {
        try {
            return localStorage.getItem('localSimpleAuth') === '1';
        } catch {
            return false;
        }
    });
    const [loggedProfessional, setLoggedProfessional] =
        useState<ProfessionalBasic | null>(() => {
            const stored = localStorage.getItem('loggedProfessional');
            return stored ? JSON.parse(stored) : null;
        });

    // Dropdown state
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    // Agenda dropdown state
    const [agendaDropdownOpen, setAgendaDropdownOpen] = useState(false);
    const agendaDropdownRef = useRef<HTMLDivElement>(null);
    // Consulta dropdown state
    const [consultaDropdownOpen, setConsultaDropdownOpen] = useState(false);
    const consultaDropdownRef = useRef<HTMLDivElement>(null);

    // Modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [modalMessage, setModalMessage] = useState('');
    // Modal de decisão para Novo Compromisso quando já existe um ativo
    // Estados de decisão de novo compromisso removidos após simplificação do menu
    // Modal configurações agenda
    const [agendaSettingsOpen, setAgendaSettingsOpen] = useState(false);

    // About modal state
    const [aboutOpen, setAboutOpen] = useState(false);
    // Estado para modal de sessão expirada
    const [sessionExpiredOpen, setSessionExpiredOpen] = useState(false);
    const [sessionExpiredMessage, setSessionExpiredMessage] = useState(
        'Sua sessão expirou. Por favor, faça login novamente.',
    );

    // Fecha dropdown ao clicar fora
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;
            if (dropdownRef.current && !dropdownRef.current.contains(target)) {
                setDropdownOpen(false);
            }
            if (
                agendaDropdownRef.current &&
                !agendaDropdownRef.current.contains(target)
            ) {
                setAgendaDropdownOpen(false);
            }
            if (
                consultaDropdownRef.current &&
                !consultaDropdownRef.current.contains(target)
            ) {
                setConsultaDropdownOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const token = getAccessToken();
        if (isTokenExpired(token)) {
            clearStoredAuth({ clearNewClientId: false });
            setLoggedProfessional(null);
        } else {
            const stored = localStorage.getItem('loggedProfessional');
            if (stored) setLoggedProfessional(JSON.parse(stored));
        }
    }, []);

    useEffect(() => {
        let cancelled = false;

        const bootstrapLocalSession = async () => {
            if (hasActiveSession()) {
                return;
            }

            setLocalBootstrapping(true);
            try {
                const res = await fetch(`${API_BASE}/token/local/`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                });

                if (!res.ok) {
                    setLocalSimpleAuth(false);
                    return;
                }

                const data = (await res.json()) as LocalBootstrapResponse;
                if (!data.access || !data.professional) {
                    setLocalSimpleAuth(false);
                    return;
                }

                localStorage.setItem('accessToken', data.access);
                localStorage.setItem(
                    'loggedProfessional',
                    JSON.stringify(data.professional),
                );
                localStorage.setItem('localSimpleAuth', data.local_mode ? '1' : '0');

                if (!cancelled) {
                    setLoggedProfessional(data.professional);
                    setLocalSimpleAuth(Boolean(data.local_mode));
                    emit('auth:login', undefined);
                    window.dispatchEvent(new Event('clearClients'));
                    window.dispatchEvent(new Event('updateClients'));
                }
            } catch {
                if (!cancelled) {
                    setLocalSimpleAuth(false);
                }
            } finally {
                if (!cancelled) {
                    setLocalBootstrapping(false);
                }
            }
        };

        void bootstrapLocalSession();

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        const disposeLogin = on('auth:login', () => {
            try {
                const stored = localStorage.getItem('loggedProfessional');
                setLoggedProfessional(stored ? JSON.parse(stored) : null);
            } catch {
                setLoggedProfessional(null);
            }
            setSessionExpiredOpen(false);
            setSessionExpiredMessage(
                'Sua sessão expirou. Por favor, faça login novamente.',
            );
        });

        const disposeLogout = on('auth:logout', detail => {
            setLoggedProfessional(null);
            setDropdownOpen(false);
            setAgendaDropdownOpen(false);
            setConsultaDropdownOpen(false);

            if (detail?.reason && detail.reason !== 'manual') {
                setSessionExpiredMessage(
                    detail.reason === 'device_session_invalid'
                        ? 'Sua sessão deste dispositivo foi encerrada ou invalidada. Faça login novamente para continuar usando agenda, notificações e ações protegidas.'
                        : 'Sua sessão expirou. Faça login novamente para continuar usando agenda, notificações e ações protegidas.',
                );
                setSessionExpiredOpen(true);
            }
        });

        return () => {
            disposeLogin();
            disposeLogout();
        };
    }, []);

    useEffect(() => {
        const node = navBarRef.current;
        if (!node) return;

        const root = document.documentElement;
        const updateNavbarHeight = () => {
            const h = Math.ceil(node.getBoundingClientRect().height);
            root.style.setProperty('--navbar-h-current', `${h}px`);
        };

        updateNavbarHeight();

        const onResize = () => updateNavbarHeight();
        window.addEventListener('resize', onResize);

        let observer: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined') {
            observer = new ResizeObserver(() => updateNavbarHeight());
            observer.observe(node);
        }

        return () => {
            window.removeEventListener('resize', onResize);
            observer?.disconnect();
        };
    }, [loggedProfessional, localBootstrapping, localSimpleAuth]);

    const openSessionExpiredState = React.useCallback(
        (
            reason: 'session_expired' | 'device_session_invalid' =
                'session_expired',
        ) => {
            dispatchLogout(reason);
        },
        [],
    );

    const toggleProtectedDropdown = React.useCallback(
        (toggle: React.Dispatch<React.SetStateAction<boolean>>) => {
            if (!hasActiveSession()) {
                openSessionExpiredState();
                return;
            }

            toggle(open => !open);
        },
        [openSessionExpiredState],
    );

    // Handler para abrir modal de novo cliente (integração futura)
    // ...existing code...

    function handleNewClient() {
        setDropdownOpen(false);
        if (!hasActiveSession()) {
            openSessionExpiredState();
            return;
        }
        if (openNewClientModal && isMobileDevice()) {
            // Caso específico: se houver modal especial mobile
            openNewClientModal();
            return;
        }
        openClientForm({});
    }

    // Handler para editar cliente (integração futura)
    // Função removida (duplicada)

    function handleEditClient() {
        setDropdownOpen(false);
        if (!selectedClientId) {
            alert('Selecione um cliente antes de editar.');
            return;
        }
        openClientForm({ id: selectedClientId });
    }

    // Helpers Agenda
    // Helper de busca de próximo agendamento removido (não utilizado após retirar 'Editar')

    // goAgendaDay removed: unificamos via modais (sem rota /schedule)

    // Edição via menu Agenda removida (opção Editar retirada)

    // handleAgendaNew removido (menu Novo Compromisso retirado)


    const handlePasswordLogin = async () => {
        setLoadingOtp(true);
        try {
            const res = await fetch(`${API_BASE}/token/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: loginEmail,
                    password: loginPassword,
                }),
            });

            let data: TokenResponse = {};
            try {
                data = await res.json();
            } catch {
                data = { message: 'Falha ao interpretar resposta do servidor' };
            }

            if (res.ok && data.access) {
                setModalMessage('Login realizado!');
                setModalOpen(true);
                localStorage.setItem('accessToken', data.access);
                setLoginPassword('');
                setLoggedProfessional(data.professional || null);
                localStorage.setItem(
                    'loggedProfessional',
                    JSON.stringify(data.professional),
                );
                localStorage.setItem('localSimpleAuth', '0');
                localStorage.setItem('lastLoginEmail', loginEmail);
                emit('auth:login', undefined);
                window.dispatchEvent(new Event('updateClients'));
                window.dispatchEvent(new Event('clearClients'));
            } else {
                setModalMessage(String(data.message || 'Credenciais inválidas'));
                setModalOpen(true);
            }
        } catch (err) {
            const detail = err instanceof Error ? err.message : String(err);
            setModalMessage(`Erro no login: ${detail}`);
            setModalOpen(true);
        }
        setLoadingOtp(false);
    };

    return (
        <div ref={navBarRef} className={styles.navBar}>
            <div className={styles.menuContainer}>
                <div className={styles.dropdownWrapper} ref={dropdownRef}>
                    <button
                        className={styles.menuButton}
                        onClick={() => {
                            if (!hasActiveSession()) {
                                openSessionExpiredState();
                                return;
                            }
                            setDropdownOpen(open => !open);
                        }}
                        aria-haspopup='true'
                        aria-expanded={dropdownOpen}
                    >
                        👤 Clientes
                        <span className={styles.caret}>▼</span>
                    </button>
                    {dropdownOpen && (
                        <div className={styles.dropdownMenu}>
                            <button
                                className={styles.dropdownItem}
                                onClick={handleNewClient}
                            >
                                Novo
                            </button>
                            <button
                                className={styles.dropdownItem}
                                onClick={handleEditClient}
                            >
                                Editar
                            </button>
                            <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    setDropdownOpen(false);
                                    setAboutOpen(true);
                                }}
                            >
                                Sobre
                            </button>
                            {/* Opções adicionais removidas para simplificar o menu de Clientes */}
                        </div>
                    )}
                </div>
                {/* Agenda dropdown reintroduzido */}
                <div className={styles.dropdownWrapper} ref={agendaDropdownRef}>
                    <button
                        className={styles.menuButton}
                        onClick={() =>
                            toggleProtectedDropdown(setAgendaDropdownOpen)
                        }
                        aria-haspopup='true'
                        aria-expanded={agendaDropdownOpen}
                    >
                        📆 Agenda <span className={styles.caret}>▼</span>
                    </button>
                    {agendaDropdownOpen && (
                        <div className={styles.dropdownMenu}>
                            <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    setAgendaDropdownOpen(false);
                                    if (!hasActiveSession()) {
                                        openSessionExpiredState();
                                        return;
                                    }
                                    // Abrir agenda diária via evento (usar {} para evitar access de propriedades em undefined no handler)
                                    emit('openDailyAgenda', {});
                                }}
                            >
                                Agenda Diária
                            </button>
                            <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    setAgendaDropdownOpen(false);
                                    if (!hasActiveSession()) {
                                        openSessionExpiredState();
                                        return;
                                    }
                                    const now = new Date();
                                    if (agendaOpeners) {
                                        agendaOpeners.openWeekly(now);
                                    } else {
                                        emit('openDailyAgenda', {});
                                    }
                                }}
                            >
                                Agenda
                            </button>
                            <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    setAgendaDropdownOpen(false);
                                    setAgendaSettingsOpen(true);
                                }}
                            >
                                Notificações
                            </button>
                        </div>
                    )}
                </div>
                <div
                    className={styles.dropdownWrapper}
                    ref={consultaDropdownRef}
                >
                    <button
                        className={styles.menuButton}
                        onClick={() =>
                            toggleProtectedDropdown(setConsultaDropdownOpen)
                        }
                        aria-haspopup='true'
                        aria-expanded={consultaDropdownOpen}
                    >
                        🩺 Catálogo <span className={styles.caret}>▼</span>
                    </button>
                    {consultaDropdownOpen && (
                        <div className={styles.dropdownMenu}>
                            <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    setConsultaDropdownOpen(false);
                                    if (!hasActiveSession()) {
                                        openSessionExpiredState();
                                        return;
                                    }
                                    navigate('/catalog/services');
                                }}
                                title='Serviços'
                            >
                                📋 Serviços
                            </button>
                            <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    setConsultaDropdownOpen(false);
                                    if (!hasActiveSession()) {
                                        openSessionExpiredState();
                                        return;
                                    }
                                    navigate('/catalog/products');
                                }}
                                title='Produtos'
                            >
                                📦 Produtos
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal de decisão removido */}
            <AgendaSettingsModal
                open={agendaSettingsOpen}
                onClose={() => setAgendaSettingsOpen(false)}
                onApply={() => {
                    // Broadcast para outros componentes recalcularem intervalos ou defaults
                    try {
                        window.dispatchEvent(
                            new CustomEvent('agendaSettingsUpdated'),
                        );
                    } catch {
                        /* noop */
                    }
                }}
            />

            <div className={styles.loginContainer}>
                {loggedProfessional ? (
                    <div className={styles.loggedInfo}>
                        <div className={styles.proNameBlock}>
                            <span className={styles.nameLine}>
                                Olá, {loggedProfessional.display_name || loggedProfessional.first_name}
                            </span>
                        </div>
                        {!localSimpleAuth && (
                            <button
                                className={
                                    styles.loginButton + ' ' + styles.logoutButton
                                }
                                onClick={() => {
                                    setLoggedProfessional(null);
                                    setLoginEmail('');
                                    setLoginPassword('');
                                    dispatchLogout('manual');
                                }}
                            >
                                Sair
                            </button>
                        )}
                        {/* Superusers são redirecionados para /admin no login e não usam ações do NavBar */}
                    </div>
                ) : (
                    <>
                        {localBootstrapping ? (
                            <span className={styles.nameLine}>Carregando sessão local...</span>
                        ) : (
                            <>
                                <input
                                    type='email'
                                    placeholder='E-mail'
                                    className={styles.loginInput}
                                    value={loginEmail}
                                    onChange={e => setLoginEmail(e.target.value)}
                                    style={{ marginRight: 6 }}
                                    autoComplete='username'
                                />
                                <input
                                    type='password'
                                    placeholder='Senha'
                                    className={styles.loginInput}
                                    value={loginPassword}
                                    onChange={e => setLoginPassword(e.target.value)}
                                    style={{ marginRight: 6, width: 160 }}
                                    autoComplete='current-password'
                                    onKeyDown={e => {
                                        if (e.key === 'Enter') {
                                            void handlePasswordLogin();
                                        }
                                    }}
                                />
                                <button
                                    className={styles.loginButton}
                                    disabled={
                                        loadingOtp ||
                                        !loginEmail ||
                                        loginPassword.length < 1
                                    }
                                    aria-busy={loadingOtp}
                                    onClick={handlePasswordLogin}
                                >
                                    {loadingOtp ? 'Entrando...' : 'Entrar'}
                                </button>
                            </>
                        )}
                    </>
                )}
            </div>

            {/* Modal padrão para mensagens */}
            <AppModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                unmountOnClose
            >
                <div className='modal-message'>
                    <h3>{modalMessage}</h3>
                    <button onClick={() => setModalOpen(false)}>Ok</button>
                </div>
            </AppModal>

            {/* Modal de sessão expirada */}
            <SessionExpiredModal
                open={sessionExpiredOpen}
                onClose={() => {
                    setSessionExpiredOpen(false);
                    dispatchLogout('manual');
                }}
                message={sessionExpiredMessage}
            />
            <AboutModal
                open={aboutOpen}
                onClose={() => setAboutOpen(false)}
                buildCommit={
                    import.meta.env?.VITE_APP_COMMIT as string | undefined
                }
                buildTime={
                    import.meta.env?.VITE_BUILD_TIME as string | undefined
                }
            />
        </div>
    );
};

