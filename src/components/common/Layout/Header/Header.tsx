import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBars, faXmark } from '@fortawesome/free-solid-svg-icons';

import authService from '../../../../services/authService';

const linkClassName = 'relative px-3 py-2 text-sm font-bold text-black transition hover:text-stone-950 after:absolute after:left-0 after:bottom-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-stone-950 after:transition-transform hover:after:scale-x-100';
const mobileLinkClassName = 'block rounded-lg px-3 py-3 text-sm font-bold text-black transition hover:bg-stone-100';
const logoutClassName = 'rounded-lg bg-[#0070E0] px-3 py-2 text-sm font-bold text-white shadow-[0_10px_25px_rgba(0,0,0,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0063C6] hover:shadow-[0_15px_30px_#00000038]';

const Header = () => {
    const isLoggedIn = Boolean(localStorage.getItem('accessToken'));
    const isAdmin = authService.getCurrentUser()?.role === 'admin';
    const isStudent = authService.getCurrentUser()?.role === 'student';
    const navigate = useNavigate();
    
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const navItems = [
        ...(isAdmin
            ? []
            : [
                { label: isStudent ? 'Course' : 'Lessons', href: '/lessons' },
                { label: 'Practice tests', href: '/practice-tests' },
            ]),
        ...(isLoggedIn && isStudent
            ? [
                { label: 'My Notebook', href: '/notebook' },
                { label: 'My Flashcards', href: '/flashcards' },
            ]
            : []),
        { label: 'About Us', href: '/about-us' },
    ];

    const accountItems = isLoggedIn
        ? [
            { label: 'Profile', href: '/profile' },
            ...(isAdmin ? [{ label: 'Accounts', href: '/admin/users' }] : []),
        ]
        : [
            { label: 'Register', href: '/register' },
            { label: 'Login', href: '/login' },
        ];

    const handleLogout = async () => {
        setIsMenuOpen(false);
        await authService.logout();
        navigate('/login');
    };

    return (
        <header className="sticky border-b border-[#e7e5e4] bg-[#EBE9E4]/90">
            <div className="flex items-center justify-between gap-6 bg-white px-6 py-3 sm:px-10 xl:grid xl:grid-cols-[1fr_auto_1fr]">
                <a href="/" className="flex-none justify-self-start">
                    <div className="text-2xl font-bold leading-none text-black">
                        SynapseSAT
                    </div>

                    <div className="text-[0.62em] font-bold uppercase tracking-[0.25em] text-[#0070E0]">
                        SAT Prep Academy
                    </div>
                </a>

                <nav className="hidden justify-center xl:flex">
                    {navItems.map((item) => (
                        <a key={item.href} href={item.href} className={`mx-2 ${linkClassName}`}>
                            {item.label}
                        </a>
                    ))}
                </nav>

                <div className="hidden flex-none items-center gap-3 justify-self-end xl:flex">
                    {accountItems.map((item) => (
                        <a key={item.href} href={item.href} className={linkClassName}>
                            {item.label}
                        </a>
                    ))}

                    {isLoggedIn && (
                        <button type="button" onClick={handleLogout} className={logoutClassName}>
                            Logout
                        </button>
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => setIsMenuOpen((prev) => !prev)}
                    aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={isMenuOpen}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-black transition hover:bg-stone-100 xl:hidden"
                >
                    <FontAwesomeIcon icon={isMenuOpen ? faXmark : faBars} className="h-5 w-5" />
                </button>
            </div>

            {isMenuOpen && (
                <nav className="border-t border-[#e7e5e4] bg-white px-6 pb-4 pt-2 sm:px-10 xl:hidden">
                    {[...navItems, ...accountItems].map((item) => (
                        <a key={item.href} href={item.href} className={mobileLinkClassName}>
                            {item.label}
                        </a>
                    ))}

                    {isLoggedIn && (
                        <button type="button" onClick={handleLogout} className={`mt-2 w-full ${logoutClassName}`}>
                            Logout
                        </button>
                    )}
                </nav>
            )}
        </header>
    );
};

export default Header;