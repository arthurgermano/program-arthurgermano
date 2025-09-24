use anchor_lang::prelude::*;
use anchor_lang::system_program;
use std::mem::size_of;

declare_id!("7dgo9LvkUxu7mdP7FLmWYQzoWVQpLwvAXLjrLFjujAe9");

#[program]
pub mod blog_dapp {
    use super::*;
    use anchor_lang::system_program;
    
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let state = &mut ctx.accounts.state;
        state.post_count = 0;
        state.authority = ctx.accounts.admin.key();
        Ok(())
    }

    pub fn create_post(ctx: Context<CreatePost>, title: String, content: String) -> Result<()> {
        let state = &mut ctx.accounts.state;
        let post = &mut ctx.accounts.post;
        let author = &ctx.accounts.author;
        let clock = Clock::get()?;

        let title_bytes = title.as_bytes();
        let content_bytes = content.as_bytes();

        // Garante que os dados cabem nos arrays
        require!(title_bytes.len() <= 50, BlogError::TitleTooLong);
        require!(content_bytes.len() <= 280, BlogError::ContentTooLong);

        // Copia os bytes para os arrays de tamanho fixo na conta
        post.title[..title_bytes.len()].copy_from_slice(title_bytes);
        post.content[..content_bytes.len()].copy_from_slice(content_bytes);

        post.author = author.key();
        post.timestamp = clock.unix_timestamp;
        post.tip_amount = 0;
        state.post_count += 1;
        Ok(())
    }

    pub fn update_post(ctx: Context<UpdatePost>, title: String, content: String) -> Result<()> {
        let post = &mut ctx.accounts.post;

        let title_bytes = title.as_bytes();
        let content_bytes = content.as_bytes();
        
        require!(title_bytes.len() <= 50, BlogError::TitleTooLong);
        require!(content_bytes.len() <= 280, BlogError::ContentTooLong);

        post.title = [0u8; 50];
        post.content = [0u8; 280];

        post.title[..title_bytes.len()].copy_from_slice(title_bytes);
        post.content[..content_bytes.len()].copy_from_slice(content_bytes);

        Ok(())
    }

    pub fn tip_post(ctx: Context<TipPost>, amount: u64) -> Result<()> {
        let post = &mut ctx.accounts.post;
        let cpi_context = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.tipper.to_account_info(),
                to: ctx.accounts.author.to_account_info(),
            },
        );
        system_program::transfer(cpi_context, amount)?;
        post.tip_amount = post.tip_amount.checked_add(amount).unwrap();
        Ok(())
    }
}

// --- CONTEXTOS ---

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(init, payer = admin, space = 8 + size_of::<BlogState>(), seeds = [b"state"], bump)]
    pub state: Account<'info, BlogState>,
    #[account(mut)]
    pub admin: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CreatePost<'info> {
    #[account(mut, seeds = [b"state"], bump)]
    pub state: Account<'info, BlogState>,
    #[account(
        init,
        payer = author,
        // CÁLCULO DE ESPAÇO ATUALIZADO para usar o tamanho da struct PostAccount
        space = 8 + size_of::<PostAccount>(),
        seeds = [b"post", state.post_count.to_le_bytes().as_ref()],
        bump
    )]
    pub post: Account<'info, PostAccount>,
    #[account(mut)]
    pub author: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdatePost<'info> {
    #[account(mut, constraint = post.author == author.key())]
    pub post: Account<'info, PostAccount>,
    pub author: Signer<'info>,
}

#[derive(Accounts)]
pub struct TipPost<'info> {
    #[account(mut)]
    pub post: Account<'info, PostAccount>,
    #[account(mut, address = post.author)]
    /// CHECK: This is not dangerous because we only use this account to receive funds.
    pub author: AccountInfo<'info>,
    #[account(mut)]
    pub tipper: Signer<'info>,
    pub system_program: Program<'info, System>,
}

// --- STRUCTS DE CONTA ---

#[account]
pub struct BlogState {
    pub post_count: u64,
    pub authority: Pubkey,
}

#[account]
pub struct PostAccount {
    pub author: Pubkey,
    pub timestamp: i64,
    // --- TIPOS DE DADOS ALTERADOS ---
    pub title: [u8; 50],   // Título com no máximo 50 bytes
    pub content: [u8; 280], // Conteúdo com no máximo 280 bytes
    pub tip_amount: u64,
}

// --- ERROS CUSTOMIZADOS ---
#[error_code]
pub enum BlogError {
    #[msg("O título não pode ter mais de 50 caracteres.")]
    TitleTooLong,
    #[msg("O conteúdo não pode ter mais de 280 caracteres.")]
    ContentTooLong,
}