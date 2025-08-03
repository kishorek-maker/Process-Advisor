const cds = require('@sap/cds');

class NotificationService {
    constructor() {
        this.emailEnabled = process.env.EMAIL_ENABLED === 'true';
        this.smsEnabled = process.env.SMS_ENABLED === 'true';
        this.pushEnabled = process.env.PUSH_ENABLED === 'true';
    }

    async sendProcessCompletionNotification(processLog) {
        try {
            console.log(`Sending completion notification for process: ${processLog.processInstanceId}`);
            
            // Get user details
            const { Users } = cds.entities('processadvisor.db');
            const user = await cds.run(
                SELECT.one.from(Users).where({ ID: processLog.createdBy_ID })
            );

            if (!user) {
                console.warn('User not found for notification');
                return;
            }

            const notification = {
                type: 'PROCESS_COMPLETION',
                title: 'Process Completed Successfully',
                message: `Your ${processLog.processType} process has been completed successfully.`,
                processId: processLog.processInstanceId,
                userId: user.ID,
                timestamp: new Date(),
                data: {
                    processType: processLog.processType,
                    completedAt: processLog.completedAt,
                    processingTime: processLog.processingTimeMinutes
                }
            };

            // Send notification through available channels
            await this.sendNotification(user, notification);
            
        } catch (error) {
            console.error('Error sending process completion notification:', error);
        }
    }

    async sendRecommendationNotification(recommendation, user) {
        try {
            console.log(`Sending recommendation notification to user: ${user.email}`);
            
            const notification = {
                type: 'NEW_RECOMMENDATION',
                title: 'New Process Recommendation Available',
                message: `A new ${recommendation.priority} priority recommendation is available: ${recommendation.title}`,
                recommendationId: recommendation.ID,
                userId: user.ID,
                timestamp: new Date(),
                data: {
                    category: recommendation.category,
                    priority: recommendation.priority,
                    confidence: recommendation.confidenceScore
                }
            };

            await this.sendNotification(user, notification);
            
        } catch (error) {
            console.error('Error sending recommendation notification:', error);
        }
    }

    async sendSLAWarningNotification(processLog) {
        try {
            console.log(`Sending SLA warning for process: ${processLog.processInstanceId}`);
            
            const { Users } = cds.entities('processadvisor.db');
            const user = await cds.run(
                SELECT.one.from(Users).where({ ID: processLog.assignedTo_ID || processLog.createdBy_ID })
            );

            if (!user) return;

            const notification = {
                type: 'SLA_WARNING',
                title: 'Process SLA Warning',
                message: `Process ${processLog.processInstanceId} is approaching its SLA deadline.`,
                processId: processLog.processInstanceId,
                userId: user.ID,
                timestamp: new Date(),
                priority: 'HIGH',
                data: {
                    processType: processLog.processType,
                    startedAt: processLog.startedAt,
                    slaHours: processLog.processTemplate?.slaHours || 24
                }
            };

            await this.sendNotification(user, notification);
            
        } catch (error) {
            console.error('Error sending SLA warning notification:', error);
        }
    }

    async sendBulkNotification(users, notification) {
        try {
            console.log(`Sending bulk notification to ${users.length} users`);
            
            const promises = users.map(user => this.sendNotification(user, notification));
            await Promise.allSettled(promises);
            
        } catch (error) {
            console.error('Error sending bulk notification:', error);
        }
    }

    async sendNotification(user, notification) {
        try {
            // Store notification in database
            await this.storeNotification(user, notification);
            
            // Send through available channels
            if (this.emailEnabled) {
                await this.sendEmailNotification(user, notification);
            }
            
            if (this.pushEnabled) {
                await this.sendPushNotification(user, notification);
            }
            
            // Log notification
            console.log(`Notification sent to ${user.email}: ${notification.title}`);
            
        } catch (error) {
            console.error('Error sending notification:', error);
        }
    }

    async storeNotification(user, notification) {
        try {
            // In a real implementation, you would store notifications in a database table
            console.log(`Storing notification for user ${user.ID}: ${notification.title}`);
            
            // Mock storage - in real implementation, insert into Notifications table
            const storedNotification = {
                ID: this.generateId(),
                user_ID: user.ID,
                type: notification.type,
                title: notification.title,
                message: notification.message,
                data: JSON.stringify(notification.data || {}),
                isRead: false,
                createdAt: new Date(),
                priority: notification.priority || 'MEDIUM'
            };
            
            // INSERT.into(Notifications).entries(storedNotification);
            
        } catch (error) {
            console.error('Error storing notification:', error);
        }
    }

    async sendEmailNotification(user, notification) {
        try {
            // Mock email sending - in real implementation, integrate with email service
            console.log(`📧 Email notification sent to ${user.email}`);
            console.log(`Subject: ${notification.title}`);
            console.log(`Message: ${notification.message}`);
            
            // In real implementation:
            // - Use SAP Cloud Platform Email Service
            // - Or integrate with SendGrid, AWS SES, etc.
            // - Include HTML templates
            // - Handle email preferences
            
        } catch (error) {
            console.error('Error sending email notification:', error);
        }
    }

    async sendPushNotification(user, notification) {
        try {
            // Mock push notification - in real implementation, integrate with push service
            console.log(`📱 Push notification sent to user ${user.ID}`);
            console.log(`Title: ${notification.title}`);
            console.log(`Message: ${notification.message}`);
            
            // In real implementation:
            // - Use Firebase Cloud Messaging
            // - Or SAP Mobile Services
            // - Handle device tokens
            // - Support different platforms (iOS, Android, Web)
            
        } catch (error) {
            console.error('Error sending push notification:', error);
        }
    }

    async sendSMSNotification(user, notification) {
        try {
            // Mock SMS sending - in real implementation, integrate with SMS service
            console.log(`📱 SMS notification sent to user ${user.ID}`);
            console.log(`Message: ${notification.message}`);
            
            // In real implementation:
            // - Use Twilio, AWS SNS, or similar service
            // - Handle phone number validation
            // - Respect SMS preferences and regulations
            
        } catch (error) {
            console.error('Error sending SMS notification:', error);
        }
    }

    async getNotificationsForUser(userId, options = {}) {
        try {
            // Mock getting notifications for user
            console.log(`Getting notifications for user: ${userId}`);
            
            // In real implementation, query Notifications table
            const notifications = [
                {
                    ID: '1',
                    type: 'PROCESS_COMPLETION',
                    title: 'Process Completed',
                    message: 'Your purchase requisition has been completed',
                    isRead: false,
                    createdAt: new Date(),
                    priority: 'MEDIUM'
                },
                {
                    ID: '2',
                    type: 'NEW_RECOMMENDATION',
                    title: 'New Recommendation',
                    message: 'A new automation recommendation is available',
                    isRead: false,
                    createdAt: new Date(),
                    priority: 'HIGH'
                }
            ];
            
            return notifications;
            
        } catch (error) {
            console.error('Error getting notifications for user:', error);
            return [];
        }
    }

    async markNotificationAsRead(notificationId, userId) {
        try {
            console.log(`Marking notification ${notificationId} as read for user ${userId}`);
            
            // In real implementation:
            // UPDATE(Notifications).set({ isRead: true }).where({ ID: notificationId, user_ID: userId });
            
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    }

    async deleteNotification(notificationId, userId) {
        try {
            console.log(`Deleting notification ${notificationId} for user ${userId}`);
            
            // In real implementation:
            // DELETE.from(Notifications).where({ ID: notificationId, user_ID: userId });
            
        } catch (error) {
            console.error('Error deleting notification:', error);
        }
    }

    async getNotificationPreferences(userId) {
        try {
            // Get user notification preferences
            const { Users } = cds.entities('processadvisor.db');
            const user = await cds.run(
                SELECT.one.from(Users).where({ ID: userId })
            );
            
            if (user && user.preferences) {
                const preferences = JSON.parse(user.preferences);
                return preferences.notifications || this.getDefaultNotificationPreferences();
            }
            
            return this.getDefaultNotificationPreferences();
            
        } catch (error) {
            console.error('Error getting notification preferences:', error);
            return this.getDefaultNotificationPreferences();
        }
    }

    async updateNotificationPreferences(userId, preferences) {
        try {
            console.log(`Updating notification preferences for user: ${userId}`);
            
            const { Users } = cds.entities('processadvisor.db');
            const user = await cds.run(
                SELECT.one.from(Users).where({ ID: userId })
            );
            
            if (user) {
                const currentPreferences = JSON.parse(user.preferences || '{}');
                currentPreferences.notifications = preferences;
                
                await cds.run(
                    UPDATE(Users).set({ 
                        preferences: JSON.stringify(currentPreferences) 
                    }).where({ ID: userId })
                );
            }
            
        } catch (error) {
            console.error('Error updating notification preferences:', error);
        }
    }

    getDefaultNotificationPreferences() {
        return {
            email: {
                processCompletion: true,
                newRecommendations: true,
                slaWarnings: true,
                systemAlerts: true
            },
            push: {
                processCompletion: true,
                newRecommendations: false,
                slaWarnings: true,
                systemAlerts: false
            },
            sms: {
                processCompletion: false,
                newRecommendations: false,
                slaWarnings: true,
                systemAlerts: false
            }
        };
    }

    generateId() {
        return Math.random().toString(36).substr(2, 9);
    }

    // Scheduled notification methods
    async checkSLAWarnings() {
        try {
            console.log('Checking for SLA warnings...');
            
            const { ProcessLogs, BusinessProcessTemplates } = cds.entities('processadvisor.db');
            
            // Find processes approaching SLA deadline
            const processes = await cds.run(
                SELECT.from(ProcessLogs)
                    .where({ status: { in: ['IN_PROGRESS', 'PENDING_APPROVAL'] } })
                    .and('startedAt < ?', new Date(Date.now() - 20 * 60 * 60 * 1000)) // 20 hours ago
            );
            
            for (const process of processes) {
                await this.sendSLAWarningNotification(process);
            }
            
        } catch (error) {
            console.error('Error checking SLA warnings:', error);
        }
    }

    async sendDailyDigest() {
        try {
            console.log('Sending daily digest notifications...');
            
            // Get all active users
            const { Users } = cds.entities('processadvisor.db');
            const users = await cds.run(
                SELECT.from(Users).where({ isActive: true })
            );
            
            for (const user of users) {
                const preferences = await this.getNotificationPreferences(user.ID);
                
                if (preferences.email.dailyDigest) {
                    await this.sendDailyDigestToUser(user);
                }
            }
            
        } catch (error) {
            console.error('Error sending daily digest:', error);
        }
    }

    async sendDailyDigestToUser(user) {
        try {
            // Generate daily digest content
            const digestData = await this.generateDailyDigest(user.ID);
            
            const notification = {
                type: 'DAILY_DIGEST',
                title: 'Daily Process Summary',
                message: `Your daily process summary: ${digestData.summary}`,
                userId: user.ID,
                timestamp: new Date(),
                data: digestData
            };
            
            await this.sendEmailNotification(user, notification);
            
        } catch (error) {
            console.error('Error sending daily digest to user:', error);
        }
    }

    async generateDailyDigest(userId) {
        // Generate daily digest data for user
        return {
            summary: '5 processes completed, 2 pending, 3 new recommendations',
            completedProcesses: 5,
            pendingProcesses: 2,
            newRecommendations: 3,
            topRecommendation: 'Automate approval workflow'
        };
    }
}

module.exports = NotificationService;
