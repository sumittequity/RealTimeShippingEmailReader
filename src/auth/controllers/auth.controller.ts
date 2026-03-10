import { Controller, Get, UseGuards, Req, Res } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { UsersService } from '../../users/services/users.service';
import { GmailService } from '../../gmail/gmail.service';

@Controller('auth/google')
export class AuthController {
    constructor(
        private usersService: UsersService,
        private gmailService: GmailService,
    ) { }

    @Get()
    @UseGuards(AuthGuard('google'))
    async googleAuth(@Req() req) { }

    @Get('callback')
    @UseGuards(AuthGuard('google'))
    async googleAuthRedirect(@Req() req, @Res() res) {
        const { email, name, refreshToken, accessToken } = req.user;

        // 1. Save or Update User in DB
        const updatePayload: any = { name, accessToken };
        // Only update refreshToken if provided (sometimes Google doesn't send it if already consented)
        if (refreshToken) {
            updatePayload.refreshToken = refreshToken;
        }

        const user = await this.usersService.findOrCreate(email, updatePayload);

        // 2. Register for Gmail Webhooks (Watch)
        if (user.refreshToken) {
            await this.gmailService.watchUserInbox(user);
        }

        // 3. Simple response
        return res.send(`Successfully linked Gmail for ${email}. You can close this window now.`);
    }
}
