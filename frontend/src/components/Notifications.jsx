import React, { useState, useEffect } from 'react';
import { Bell, X, Check } from 'lucide-react';
import './Notifications.css';

const Notifications = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState([
        {
            id: 1,
            title: 'Case Update',
            message: 'New evidence added to Case FIR-2024-001.',
            time: '2 mins ago',
            read: false,
            type: 'info'
        },
        {
            id: 2,
            title: 'Task Assigned',
            message: 'You have been assigned to investigate specific leads in the Downtown Robbery case.',
            time: '1 hour ago',
            read: false,
            type: 'warning'
        },
        {
            id: 3,
            title: 'System Alert',
            message: 'Database maintenance scheduled for Sunday 2 AM.',
            time: '5 hours ago',
            read: true,
            type: 'system'
        }
    ]);

    const unreadCount = notifications.filter(n => !n.read).length;

    const toggleOpen = () => setIsOpen(!isOpen);

    const markAsRead = (id) => {
        setNotifications(notifications.map(n =>
            n.id === id ? { ...n, read: true } : n
        ));
    };

    const markAllRead = () => {
        setNotifications(notifications.map(n => ({ ...n, read: true })));
    };

    const deleteNotification = (id) => {
        setNotifications(notifications.filter(n => n.id !== id));
    };

    return (
        <div className="notifications-container">
            <button className="notification-trigger" onClick={toggleOpen}>
                <Bell size={20} />
                {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
            </button>

            {isOpen && (
                <div className="notifications-dropdown">
                    <div className="notifications-header">
                        <h3>Notifications</h3>
                        {unreadCount > 0 && (
                            <button className="mark-all-read" onClick={markAllRead}>
                                Mark all read
                            </button>
                        )}
                        <button className="close-btn" onClick={() => setIsOpen(false)}>
                            <X size={16} />
                        </button>
                    </div>

                    <div className="notifications-list">
                        {notifications.length === 0 ? (
                            <div className="no-notifications">
                                <Bell size={32} />
                                <p>No notifications</p>
                            </div>
                        ) : (
                            notifications.map(notification => (
                                <div
                                    key={notification.id}
                                    className={`notification-item ${notification.read ? 'read' : 'unread'} ${notification.type}`}
                                >
                                    <div className="notification-content">
                                        <h4>{notification.title}</h4>
                                        <p>{notification.message}</p>
                                        <span className="time">{notification.time}</span>
                                    </div>
                                    <div className="notification-actions">
                                        {!notification.read && (
                                            <button
                                                className="action-btn check"
                                                title="Mark as read"
                                                onClick={() => markAsRead(notification.id)}
                                            >
                                                <Check size={14} />
                                            </button>
                                        )}
                                        <button
                                            className="action-btn delete"
                                            title="Delete"
                                            onClick={() => deleteNotification(notification.id)}
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Notifications;
